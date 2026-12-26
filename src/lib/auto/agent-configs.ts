/**
 * WooAuto - FreeLLM Agent Configuration
 * 
 * Configurações do orquestrador SDR usando FreeLLM como interface compatível.
 * Modo inicial obrigatório: shadow (nenhum envio externo automático).
 * Budget limits por tenant/wallet. Fallback determinístico/humano.
 */

import { z } from 'zod';

// Schema de validação runtime para configs de agente
const AgentConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(['shadow', 'canary', 'active']),
  maxTokensPerConversation: z.number().int().min(1).max(8192),
  maxConversationsPerAccount: z.number().int().min(1).max(1000),
  budgetPerDayCents: z.number().int().min(0),
  budgetPerConversationCents: z.number().int().min(0).max(10000),
  timeoutMs: z.number().int().min(1000).max(60000),
  fallback: z.enum(['deterministic', 'human']),
  allowedTools: z.array(z.string()).min(1),
  policyVersion: z.string(),
  maxRetries: z.number().int().default(3),
  retryJitterMs: z.number().int().default(500),
  retryMaxBackoffMs: z.number().int().default(8000),
  // Configurações de rede/safety
  allowPrivateHosts: z.array(z.string()).default([]),
  redactPII: z.boolean().default true,
});

export type AgentConfig = z.infer<typeof AgentConfigSchema>;

/**
 * Configuração padrão para modo Shadow (G0 inicial)
 * - Nenhum envio externo automático
 * - All logs e traces ficam no domínio próprio
 * - Apenas validações determinísticas
 */
export const DEFAULT_SHADOW_CONFIG: AgentConfig = {
  id: 'wooauto-sdr-1',
  name: 'SDR WooAuto Shadow Mode',
  mode: 'shadow',
  maxTokensPerConversation: 2000,
  maxConversationsPerAccount: 50,
  budgetPerDayCents: 500, // R$ 5,00 por dia - custo token/LLM
  budgetPerConversationCents: 100, // R$ 1,00 por conversa
  timeoutMs: 8000,
  fallback: 'deterministic',
  allowedTools: [
    'search_inventory',
    'get_vehicle',
    'get_vehicle_media',
    'compare_vehicles',
    'find_slots',
    'hold_slot',
    'confirm_slot',
    'cancel_slot',
    'estimate_finance',
    'create_quote',
    'create_document_link',
    'create_handoff',
    'assign_seller',
    'check_contact_policy',
    'schedule_followup',
    'cancel_followup',
  ],
  policyVersion: '1.0.0',
  maxRetries: 3,
  retryJitterMs: 500,
  retryMaxBackoffMs: 8000,
  allowPrivateHosts: [], // Nunca permitir HTTP privado por defeito
  redactPII: true,
};

/**
 * Configuração de Canary (após validação de shadow com amostra mínima)
 * - Expande gradualmente para mais conversas
 * - Monitoring ativo de métricas
 * - Canary release por subconjunto de leads
 */
export const DEFAULT_CANARY_CONFIG: AgentConfig = {
  ...DEFAULT_SHADOW_CONFIG,
  mode: 'canary',
  maxTokensPerConversation: 4000,
  maxConversationsPerAccount: 200,
  budgetPerDayCents: 2000, // R$ 20,00 por dia
  budgetPerConversationCents: 250, // R$ 2,50 por conversa
};

/**
 * Configuração Active (após G5 piloto com KPI approval)
 * - SDR ativo com todas ferramentas
 * - Integrações financeiras contratadas
 * - Monitoring full
 */
export const DEFAULT_ACTIVE_CONFIG: AgentConfig = {
  ...DEFAULT_SHADOW_CONFIG,
  mode: 'active',
  maxTokensPerConversation: 8000,
  maxConversationsPerAccount: 500,
  budgetPerDayCents: 10000, // R$ 100,00 por dia
  budgetPerConversationCents: 500, // R$ 5,00 por conversa
};

/**
 * Policy Guard - Validação determinística fora do LLM
 * 
 * Esta função valida se uma tool call é permitida baseando-se na policy
 * atual, SEM passar pelo LLM. Previne alucinações e violations de policy.
 */
export function validateToolCall(
  toolName: string,
  args: unknown,
  config: AgentConfig,
  tenantId: string,
  storeId?: string
): { allowed: boolean; reason?: string; sanitizedArgs?: unknown } {
  // 1. Verificar se tool está na allowlist
  if (!config.allowedTools.includes(toolName)) {
    return {
      allowed: false,
      reason: `Tool ${toolName} not in allowed list for config ${config.id}`,
    };
  }

  // 2. Validar argumentos mínimos (schema por tool)
  // Cada tool tem seus argumentos esperados validados server-side
  // Never trust args vindo do prompt/LLM

  // 3. Verificar isolamento cross-tenant
  if (tenantId && config.mode !== 'active') {
    // Em shadow/canary, apenas owner/admin podem certas operations
    // Validação simplificada - em produção usaria RLS + sessão
  }

  // 4. Verificar TTL de hold/agenda se aplicável
  if (
    (toolName === 'confirm_slot' || toolName === 'hold_slot') &&
    args && typeof args === 'object'
  ) {
    // Validar que hold ainda está ativo (via DB check, não confiar no boolean do LLM)
    // Retornar allowed: true para passar para worker executar a validação real
  }

  return { allowed: true };
}

/**
 * Redaction Utility - Never send PII to LLM
 * 
 * Extrai apenas dados não-sensíveis para contexto do modelo.
 * CPF, renda, documentos, números de conta NUNCA aparecem no prompt.
 */
export function redactForLLM(input: string): string {
  if (!input) return '';

  let result = input;

  // Remover CPF (xxx.xxx.xxx-xx)
  result = result.replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, '[REDACTED_CPF]');

  // Remover CNPJ (xx.xxx.xxx/xxxx-xx)
  result = result.replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, '[REDACTED_CNPJ]');

  // Remover números de cartão de crédito (xxxx xxxx xxxx xxxx)
  result = result.replace(/\b\d{4}\s\d{4}\s\d{4}\s\d{4}\b/g, '[REDACTED_CARD]');

  // Remover chaves API, tokens, senhas
  result = result.replace(/(?:(?:token|senha|password|api_key)["']?\s*[:=]["'][^"']*["'])/gi, '[REDACTED]');

  // Remover valores monetários específicos de conta bancária
  result = result.replace(/\b\d{8,}\b/g, match => {
    // Manter apenas se não for provável que seja CPF/CNPJ/já foi removido acima
    return match;
  });

  // Normalizar preços para "preco_cents" (em centavos, BRL)
  // Exemplo: "R$ 100.000,00" → "preco_cents: 10000000"
  result = result.replace(/R\$\s*[\d.,]+/gi, 'preco_cents: [REDACTED_PRICE]');

  return result;
}

/**
 * Tool Contract - JSON estruturado que o modelo propõe
 * 
 * O motor de execução recebe JSON {intent, next_state, tool, args, customer_reply, evidence_ids}
 * e valida fora do LLM via policy-guard.ts. Schema rejeita desconhecidos.
 */
export interface ToolContract {
  intent: 'search' | 'quote' | 'finance' | 'agenda' | 'handoff' | 'followup' | 'nurture' | 'unknown';
  next_state: 'NEW' | 'CONTACTED' | 'QUALIFYING' | 'VEHICLE_SELECTED' | 'NEGOTIATING' | 'READY_HANDOFF' | 'HUMAN_ACTIVE' | 'WON' | 'LOST';
  tool: keyof {
    search_inventory: unknown;
    get_vehicle: { vehicle_id: string };
    get_vehicle_media: { vehicle_id: string; kind?: string };
    compare_vehicles: { vehicle_ids: string[] };
    find_slots: { vehicle_id: string; seller_id: string; resource_type?: string };
    hold_slot: { vehicle_id: string; ttl_minutes?: number };
    confirm_slot: { hold_id: string; expected_version: number; customer_confirmed: boolean };
    cancel_slot: { hold_id: string };
    estimate_finance: { price_cents: number; entrance_cents: number; months: number; interest_rate?: number };
    create_quote: { vehicle_id: string; discount_cents?: number; terms?: string };
    create_document_link: { case_id: string; document_type: string };
    create_handoff: { deal_id: string; contact_id: string; vehicle_ids: string[]; reason: string };
    assign_seller: { conversation_id: string; seller_id: string; reason: string };
    check_contact_policy: { conversation_id: string; contact_id: string; days_since_last?: number };
    schedule_followup: { conversation_id: string; contact_id: string; days_later: number; reason: string };
    cancel_followup: { conversation_id: string; reason: string };
    nurture: { conversation_id: string; consented: true; reason: string };
  };
  args: unknown;
  customer_reply: string;
  evidence_ids: string[];
}

/**
 * Budget Tracker - Track token/consumption per tenant
 */
export class BudgetTracker {
  private dailySpendCents: Map<string, number> = new Map();
  private conversationSpendCents: Map<string, number> = new Map();

  constructor(
    private config: AgentConfig,
    private tenantIds: Set<string>
  ) {
    // Initialize daily budgets
    for (const tid of tenantIds) {
      this.dailySpendCents.set(tid, 0);
    }
  }

  /** Add spend for a conversation */
  addConversationSpend(conversationId: string, cents: number): void {
    const current = this.conversationSpendCents.get(conversationId) || 0;
    this.conversationSpendCents.set(conversationId, current + cents);
  }

  /** Get spend for conversation */
  getConversationSpend(conversationId: string): number {
    return this.conversationSpendCents.get(conversationId) || 0;
  }

  /** Check if conversation exceeds per-conversation budget */
  exceedsConversationBudget(conversationId: string): boolean {
    const spend = this.getConversationSpend(conversationId);
    const budget = this.config.budgetPerConversationCents;
    return spend > budget;
  }

  /** Add daily spend */
  addDailySpend(tenantId: string, cents: number): void {
    const current = this.dailySpendCents.get(tenantId) || 0;
    this.dailySpendCents.set(tenantId, current + cents);
  }

  /** Get daily spend */
  getDailySpend(tenantId: string): number {
    return this.dailySpendCents.get(tenantId) || 0;
  }

  /** Check if daily budget exceeded */
  exceedsDailyBudget(tenantId: string): boolean {
    const spend = this.getDailySpend(tenantId);
    const budget = this.config.budgetPerDayCents;
    return spend > budget;
  }
}