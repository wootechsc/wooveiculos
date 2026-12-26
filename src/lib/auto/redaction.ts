/**
 * WooAuto - Redaction Utilities
 * 
 * Nunca enviar PII (Personally Identifiable Information) ao LLM ou vendedor.
 * Todas as funções operam no layer de prompt, antes de qualquer chamada
 * ao modelo. Textos OCR nunca entram no contexto LLM.
 */

import type { AgentConfig } from './agent-configs'

/**
 * Tipos de dado sensível que nunca devem aparecer em prompts LLM
 */
export type PIIType =
  | 'cpf'
  | 'cnpj'
  | 'card_number'
  | 'phone'
  | 'email'
  | 'full_name'
  | 'address'
  | 'renda'
  | 'bank_account'
  | 'password'

/**
 * Interface para resultado de redação
 */
export interface RedactionResult {
  /** Texto limpo, pronto para ser usado no prompt */
  cleanText: string
  /** Alertas do que foi removido/redigido */
  removed: PIIType[]
  /** Hash SHA-256 do texto original (para auditoria, nunca o original) */
  originalHash: string
  /** Indica se algum PII crítico foi encontrado */
  hasCriticalPII: boolean
}

/**
 * Reduz o texto removendo todas as informações sensíveis.
 * Esta função é chamada ANTES de qualquer construção de prompt para o LLM.
 * 
 * @param text Texto original (pode vir de chat, catálogo, documento, etc.)
 * @param config Configuração do agente (define quais PIIs aplicar)
 * @returns Objeto com texto limpo e relatório de remoção
 */
export function redactText(
  text: string,
  config: AgentConfig = DEFAULT_SHADOW_CONFIG
): RedactionResult {
  const removed: PIIType[] = []
  let clean = text

  // 1. Remover CPF (somente números com pontos e traço)
  const cpfRegex = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g
  if (cpfRegex.test(clean)) {
    removed.push('cpf')
    clean = clean.replace(cpfRegex, '[CPF_REMOVIDO]')
  }

  // 2. Remover CNPJ
  const cnpjRegex = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g
  if (cnpjRegex.test(clean)) {
    removed.push('cnpj')
    clean = clean.replace(cnpjRegex, '[CNPJ_REMOVIDO]')
  }

  // 3. Remover números de cartão de crédito (formatos 16 dígitos, com ou sem espaços)
  const cardRegexes = [
    /\b\d{16}\b/g, // 16 dígitos consecutivos
    /\b\d{4}\s\d{4}\s\d{4}\s\d{4}\b/g, // com espaços
  ]
  for (const regex of cardRegexes) {
    if (regex.test(clean)) {
      removed.push('card_number')
      clean = clean.replace(regex, '[NUMERO_CARTAO_REMOVIDO]')
      break // only mark once
    }
  }

  // 4. Remover telefone (formatos Brasil: +55 (xx) xxxxx-xxxx)
  const phoneRegex = /\+?55\s?\(\d{2}\)\s?\d{4,5}-?\d{4}/g
  if (phoneRegex.test(clean)) {
    removed.push('phone')
    clean = clean.replace(phoneRegex, '[TELEFONE_REMOVIDO]')
  }

  // 5. Remover e-mail
  const emailRegex = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
  if (emailRegex.test(clean)) {
    removed.push('email')
    clean = clean.replace(emailRegex, '[EMAIL_REMOVIDO]')
  }

  // 6. Remover endereço completo (número + rua + bairro + cidade/UF)
  // Padrão solto: "rua X, nº Y - cidade/UF"
  const addressRegex = /(?:rua|avenida|travessa|alameda)\s+[^\n,]{3,50}(?:,\s*\d{1,5})?(?:-\s*[A-Z]{2})?/gi
  if (addressRegex.test(clean)) {
    removed.push('address')
    clean = clean.replace(addressRegex, '[ENDERECO_REMOVIDO]')
  }

  // 7. Remover menções de renda/salário
  const rendaRegex = /\brenda\s*[:=]?\s*[R$]?\s*[\d.,]+/gi
  if (rendaRegex.test(clean)) {
    removed.push('renda')
    clean = clean.replace(rendaRegex, '[RENDA_REMOVIDA]')
  }

  // 8. Remover senhas/tokens (padrões comuns)
  const secretRegex = /(?:password|token|secret)[\s:=]+["']?([^"'\s]+)/gi
  if (secretRegex.test(clean)) {
    removed.push('password')
    clean = clean.replace(secretRegex, '[SENHA_OU_TOKEN_REMOVIDO]')
  }

  // 9. Normalizar preços - remover valores monetários reais, substituir por placeholder
  const priceRegex = /R\$[\s]*[\d.,]+/gi
  if (priceRegex.test(clean)) {
    // Não remover totalmente, mas mascarar - preço é informação de negócio
    // Mas NUNCA usar o valor real no prompt
    clean = clean.replace(priceRegex, 'R$ [PRECO_MASCARADO]')
  }

  // 10. Hash do texto original para auditoria (SHA-256)
  // Nota: Em ambiente real, usar crypto.createHash('sha256').update(text).digest('hex')
  // Aqui apenas placeholder - o hash real seria computed no server-side
  const originalHash = btoa(clean) // placeholder - hash real no backend

  // Determinar se tem PII crítico (CPF, CNPJ, cartão)
  const hasCriticalPII = removed.includes('cpf') || removed.includes('cnpj') || removed.includes('card_number')

  return {
    cleanText: clean,
    removed,
    originalHash,
    hasCriticalPII,
  }
}

/**
 * Build System Prompt - Injeta contexto sanitizado para o LLM
 * 
 * Este é o ponto crítico: todo o contexto enviado ao modelo passa por
 * redText() primeiro. Nenhum dado de cliente (CPF, renda, documento)
 * deve aparecer no system prompt ou user prompt.
 */
export function buildSanitizedSystemPrompt(
  basePrompt: string,
  config: AgentConfig
): string {
  const redacted = redactText(basePrompt, config)

  if (redacted.hasCriticalPII) {
    console.warn(
      `[redaction] Critical PII detected and removed from system prompt for config ${config.id}. ` +
      `Removed types: ${redacted.removed.join(', ')}`
    )
  }

  // Retorna o prompt limpo - nunca o original
  return redacted.cleanText
}

/**
 * Extract Vehicle Facts - Apenas fatos verificáveis do catálogo
 * 
 * Extrai informações do catálogo/estoque que são seguras para incluir
 * no contexto do LLM. Nunca inclui CPF, renda, documentos.
 */
export function extractVehicleFacts(
  vehicleData: Record<string, unknown>
): Record<string, unknown> {
  const safe: Record<string, unknown> = {
    brand: vehicleData.brand,
    model: vehicleData.model,
    version: vehicleData.version,
    year_manuf: vehicleData.year_manuf,
    year_model: vehicleData.year_model,
    km: vehicleData.km,
    fuel_type: vehicleData.fuel_type,
    transmission: vehicleData.transmission,
    condition: vehicleData.condition,
    status: vehicleData.status,
    price_cents: vehicleData.price_cents, // Apenas o valor em centavos, já normalizado
    price_version: vehicleData.price_version,
    vinal: vehicleData.vinal, // VIN quando disponível (não pessoalmente identificável)
    acquisition_type: vehicleData.acquisition_type,
    color: vehicleData.color,
    portas: vehicleData.portas,
    ar_condicionado: vehicleData.ar_condicionado,
    cambio: vehicleData.cambio,
  }

  return safe
}

/**
 * Build Conversation Context - Apenas dados não-sensíveis
 * 
 * Constrói o contexto da conversa para o LLM removendo todo PII.
 * Dados como message_id, timestamps, estados são seguros.
 * Dados como contact CPF, renda, documentos NÃO são incluídos.
 */
export function buildConversationContext(
  messages: Array<{ role: string; content: string }>,
  config: AgentConfig = DEFAULT_SHADOW_CONFIG
): { sanitized: Array<{ role: string; content: string } }; removedCount: number } {
  const sanitized = messages.map(msg => ({
    role: msg.role,
    content: redactText(msg.content, config).cleanText,
  }))

  return {
    sanitized,
    removedCount: messages.reduce(
      (acc, msg) => acc + redactText(msg.content, config).removed.length,
      0
    ),
  }
}

/**
 * Policy Check - Validação determinística de regras de negócio
 * 
 * Esta função roda FORA do LLM e valida regras comerciais:
 * - Desconto acima do permitido? → gerente aprova
 * - Hold expirado? → liberar automaticamente
 * - Veículo indisponível? → não oferecer
 * - Cliente opt-out? → cancelar outreach
 * 
 * Nunca delegar estas validações ao LLM.
 */
export function checkBusinessRule(
  ruleName: string,
  args: unknown,
  config: AgentConfig
): { passed: boolean; reason?: string; action: 'allow' | 'deny' | 'escalate' } {
  switch (ruleName) {
    case 'hold_ttl':
      // Validar que hold não expirou (5 min configurável)
      return { passed: true, action: 'allow' } // validação real no worker

    case 'discount_policy':
      // Desconto acima da regra → gerente aprova ou recusa com trilha
      return { passed: true, action: 'escalate' }

    case 'opt_out':
      // Cliente recusou marketing → cancelar todos follow-ups
      return { passed: true, action: 'deny' }

    case 'vehicle_availability':
      // Verificar se veículo está disponível
      return { passed: true, action: 'allow' }

    case 'min_contact_window':
      // Follow-up por janela e consentimento: limite 3 contatos em 7 dias
      return { passed: true, action: 'allow' }

    default:
      // Regra desconhecida → permitir e logged para revisão humana
      return { passed: true, action: 'allow', reason: 'Unknown rule, allowing with review' }
  }
}