# WooAuto — LGPD, Segurança e Compliance

> [!NOTE]
> Este documento consolida os controles técnicos e o mapa inicial de conformidade (Lei 13.709/2018 — LGPD, ANPD Resolução 15/2024, CMN 4.881/4.935 e CDC). Não constitui parecer jurídico — validar enquadramento final com jurídico/encarregado (DPO) antes de produção.

## 1. Mapa de Tratamento por Finalidade (ROPA Base)

| Finalidade | Papel Sugerido | Base Legal Candidata | Dados Mínimos | Retenção Default (Validar Jurídico) |
|---|---|---|---|---|
| Atendimento comercial / qualificação | Loja = Controladora; WooTech = Operadora | Procedimentos preliminares / execução de contrato | Nome, telefone, preferências de veículo | Lead inativo: 90 dias para reavaliação |
| Marketing / follow-up promocional | Loja = Controladora | Consentimento específico/revogável ou legítimo interesse avaliado | Contato, preferência, status opt-out | Até revogação/opt-out imediato |
| Financiamento e envio documental | Loja + Instituição Financeira (controladora independente) | Base contratual/autorização específica por banco | Dados exigidos pelo esquema do banco no portal | Proposta não enviada: 30 dias |
| Registros fiscais (NF-e) | Loja = Controladora | Obrigação legal/regulatória | Dados fiscais da operação | Conforme prazo legal tributário |
| Auditoria e segurança | WooTech / Loja | Obrigação legal / legítimo interesse | `actor`, `action`, `correlation_id`, hash redigido | Conforme política de segurança (sem PII) |

## 2. Threat Model e Controles Implementados

| Ameaça | Controle Técnico WooAuto |
|---|---|
| Spoof de webhook financeiro/WhatsApp | Verificação HMAC com `rawBody` e `timingSafeEqual` + deduplicação `event_id` |
| IDOR / Cross-tenant | FKs compostas `(id, account_id)` + RLS `WITH CHECK` + escopo de loja no servidor |
| Prompt Injection (chat/catálogo/doc) | Dados externos marcados como não confiáveis; `policy-guard.ts` fora do LLM; detecção de padrões adversariais |
| Vazamento de PII/documentos via LLM | `redaction.ts` mascara CPF/RG/CNPJ/renda/tokens; OCR jamais enviado ao LLM |
| Malware via upload documental | Allowlist PDF/JPEG/PNG, validação de magic bytes, limite 10 MB, SHA-256, quarentena privada e scan |
| Abuso de upload / brute force portal | Token CSPRNG armazenado como hash SHA-256, TTL 30 min, uso único, rate limit, OTP |
| Acesso interno indevido (insider) | Step-up para documentos, visualização mascarada, download em massa bloqueado, `auto_access_logs` |
| Duplo agendamento / dupla reserva | Exclusion constraint `btree_gist` + índice único parcial + versionamento otimista |
| Fraude de status financeiro | Status monotônico por sequência/timestamp + eventos fora de ordem em revisão + `ManualFinanceAdapter` |
| SSRF no adapter de IA | `isDeliverableUrl` + `pinnedFetch` + allowlist explícita de hosts privados |
| Abuso de desconto | Policy determinística por loja/categoria; acima do teto exige aprovação de gerente |
| XSS / Clickjacking | Headers em `next.config.ts` (`X-Frame-Options: DENY`, `nosniff`, HSTS, CSP-Report-Only) |

## 3. Resposta a Incidentes (ANPD 15/2024)
1. **Conter imediatamente:** acionar kill switch (`POST /api/auto/v1/agent/pause`), pausar conector afetado e revogar sessões/tokens.
2. **Preservar evidências sem difundir PII:** exportar `auto_audit_events` redigidos com `correlation_id`.
3. **Rotacionar segredos:** usar `npm run secrets:reencrypt` (`docs/encryption-key-rotation.md`) e rotacionar chaves de webhook/provedor.
4. **Avaliar risco/dano relevante e acionar controlador/DPO:** prazo regulatório de referência ANPD 15/2024 = 3 dias úteis (confirmar contagem e exceções com jurídico).
5. **Restaurar e reaplicar tombstones:** em caso de restore de backup, reaplicar eliminações (`auto_privacy_requests`).
