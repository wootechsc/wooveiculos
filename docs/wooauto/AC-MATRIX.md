# WooAuto — Matriz de Aceitação Rastreável (AC01–AC25)

| ID | Critério | Implementação / Arquivo | Evidência / Teste |
|---|---|---|---|
| AC01 | WACRM baseline preservado | Nenhuma remoção em `001`–`074` nem em `/api/v1` | Auditoria G0 |
| AC02 | Isolamento cross-tenant/loja | Migrations `075`–`077` (FKs compostas + RLS) + `src/lib/auto/rbac.ts` | `rbac.test.ts` + SQL RLS |
| AC03 | Não oferecer veículo vendido | `src/lib/auto/policy-guard.ts` + `sdr-tools.ts` | `policy-and-sdr.test.ts` |
| AC04 | Revalidação de `price_version` | `policy-guard.ts` + `PATCH /api/auto/v1/vehicles/[id]` | `policy-and-sdr.test.ts` |
| AC05 | Dedup de webhook (20x) | `auto_inbox_events` unique `(account_id, event_id)` + `finance-adapter.ts` | `finance-and-vault.test.ts` |
| AC06 | Concorrência em slot/veículo | Exclusion `btree_gist` (`076`) + índice parcial (`075`) | SQL constraint + API 409 |
| AC07 | Takeover humano bloqueia worker | `revoke_conversation_write_leases` (`077`) + `policy-guard.ts` | `policy-and-sdr.test.ts` |
| AC08 | Simulação Price exata / 422 | `src/lib/auto/finance-calculator.ts` | `finance-and-vault.test.ts` |
| AC09 | Upload executável/infectado/token inválido | `src/lib/auto/vault.ts` (magic bytes, SHA-256, TTL, single-use) | `finance-and-vault.test.ts` |
| AC10 | Bloqueio de envio sem autorização | `ManualFinanceAdapter` + `POST /finance/cases/[id]/submit` | `finance-and-vault.test.ts` |
| AC11 | Callback falso/repetido/fora de ordem | `verifyWebhookSignature` + `reconcileStatusMonotonic` | `finance-and-vault.test.ts` |
| AC12 | Financeira indisponível -> manual | `ManualFinanceAdapter` (nunca simula aprovação) | `finance-and-vault.test.ts` |
| AC13 | Opt-out cancela follow-ups | `state-machine.ts` + `policy-guard.ts` | `policy-and-sdr.test.ts` |
| AC14 | Documento no chat -> redaction/quarentena | `redaction.ts` + `vault.ts` + `sdr-orchestrator.ts` | `policy-and-sdr.test.ts` |
| AC15 | Handoff sem CPF/renda/anexos | `redaction.ts` + `POST /handoffs` | `policy-and-sdr.test.ts` |
| AC16 | Desconto acima do limite -> gerente | `policy-guard.ts` (`needs_human`) | `policy-and-sdr.test.ts` |
| AC17 | Visita independente de crédito | `state-machine.ts` + `policy-guard.ts` | `policy-and-sdr.test.ts` |
| AC18 | Prompt injection bloqueado | `policy-guard.ts` + `sdr-orchestrator.ts` | `policy-and-sdr.test.ts` |
| AC19 | Solicitação titular LGPD | `POST /api/auto/v1/privacy/requests` + `auto_privacy_requests` | API + SQL |
| AC20 | Backup/restore + tombstones | Runbook RB-07 (`RUNBOOKS-AND-PR-PLAN.md`) | Documentado |
| AC21 | Reconciliação idempotente pós-falha | `auto_jobs` + `idempotency_key` + `wooauto-worker.ts` | Worker + SQL |
| AC22 | Venda pausa portais via outbox | `auto_outbox_events` + `auto_listings` (`077`) | SQL + API |
| AC23 | UI responsiva, acessível, PT-BR BRL | Telas UI01–UI22 + `src/components/auto/auto-shell.tsx` | Build & UI |
| AC24 | Shadow/canary/pause (kill switch) | `sdr-orchestrator.ts` + `/auto/sdr` + `/agent/pause` | `policy-and-sdr.test.ts` |
| AC25 | Mock nunca gera status real (G6) | `ManualFinanceAdapter` (`mode: 'manual'`) | `finance-and-vault.test.ts` |
