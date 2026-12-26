# ADR-002: Arquitetura do SDR Autônomo (Orquestrador Único + Policy Guard + FreeLLM)

- **Status:** Aceito (Gate G0)
- **Data:** 2026-12-26

## Contexto
O adapter `src/lib/ai/providers/openai-compatible.ts` do WACRM retorna `{content, usage}` e não assume native tool calling. Além disso, dados privados (CPF, renda, OCR de documentos) jamais podem entrar diretamente no prompt do LLM.

## Decisão
1. **Um único orquestrador SDR por conversa** (`src/lib/auto/sdr-orchestrator.ts`) acionando módulos especialistas tipados (Router, Estoque, Comercial, Crédito, Agenda, Follow-up, Handoff, Auditor) — nunca 74 agentes simultâneos.
2. O modelo propõe apenas JSON estrito: `{intent, next_state, tool, args, customer_reply, evidence_ids}`. Campos desconhecidos são rejeitados.
3. Um **Policy Guard determinístico fora do LLM** (`src/lib/auto/policy-guard.ts`) decide `allowed | denied | needs_human` verificando estoque real, versão do preço, limite de desconto, opt-out, takeover humano e proteção contra prompt injection.
4. Redaction obrigatório (`src/lib/auto/redaction.ts`) antes de enviar contexto ao FreeLLM ou gravar logs/auditoria/handoffs.
5. Modos operacionais por loja/canal: `off | shadow | canary | active` (kill switch imediato).

## Consequências
- Zero alucinação de preço/disponibilidade/aprovação de crédito.
- Auditabilidade integral de cada ação com `request_id`, `idempotency_key`, `policy_version`, `prompt_version` e hash redigido.
