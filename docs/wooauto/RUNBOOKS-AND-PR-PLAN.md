# WooAuto — Runbooks Operacionais, Squads e Plano de PRs

## 1. Runbooks de Operação

### RB-01: Fila Presa (`auto_jobs`)
1. Verificar `oldest_job_age` e contagem por status (`pending`, `leased`, `dlq`).
2. Executar `SELECT public.recover_stale_auto_jobs(interval '5 minutes');` para liberar leases órfãos.
3. Inspecionar erros redigidos na DLQ (sem PII) e fazer replay escopado após corrigir causa raiz.

### RB-02: Perda de Canal (WhatsApp / Meta Cloud API)
1. Verificar `GET /api/health` e `whatsapp_config.last_registration_error`.
2. Manter webhooks respondendo 2xx após persistir em `auto_inbox_events`.
3. Acionar aviso aos operadores na UI11 (`/auto/sdr`) e assumir atendimentos críticos manualmente.

### RB-03: Parceiro Financeiro Indisponível
1. O `FinanceAdapter` retorna erro retryable (timeout **nunca** é recusa).
2. Caso permanece em `pending`/`error` e tarefa é criada para operador autorizado (`ManualFinanceAdapter`).
3. Após resposta oficial no portal do banco, registrar protocolo e evidência em `/auto/financiamento`.

### RB-04: Divergência de Preço Pós-Cotação
1. `PATCH /api/auto/v1/vehicles/:id` incrementa `price_version` e grava em `auto_vehicle_price_history`.
2. Confirmação de cotação ou agendamento com versão antiga retorna `409 Conflict` e exige recálculo.
3. Informar cliente com transparência usando o novo `price_version`.

### RB-05: Desativar SDR (Kill Switch)
1. Acionar botão **Pausar IA** em `/auto/sdr` (ou `POST /api/auto/v1/agent/pause` com `scope: 'store' | 'channel' | 'conversation'`).
2. Confirmar revogação atômica de leases de escrita do worker e gravação em `auto_audit_events`.
3. Retomada apenas por papel autorizado (`admin` / `sales_manager`) com motivo auditado.

### RB-06: Vazamento / Suspeita de Incidente
Seguir seção 3 de [`LGPD-SECURITY-COMPLIANCE.md`](./LGPD-SECURITY-COMPLIANCE.md).

### RB-07: Backup e Restore Drill
1. Restaurar snapshot em banco isolado.
2. Confirmar migrations `001`–`077` aplicadas.
3. Reaplicar tombstones de solicitações de eliminação concluídas em `auto_privacy_requests`.
4. Validar metas iniciais RPO 24h / RTO 4h e registrar evidência mensal.

## 2. Mapeamento de Squads (74 Posições Conceituais) & Plano de PRs

| PR | Squad Principal | Escopo | Gate |
|---|---|---|---|
| PR-01 | Arquitetura/Reuso (7) | Gate G0, ADRs, SBOM, `.env.example`, OpenAPI, ERD | G0 |
| PR-02 | Backend/Dados (12) | Migrations `075`–`077`, RLS, seed sintético, worker durável | G1 |
| PR-03 | Agentes IA (10) | Prompt v1.0, tools allowlist, policy guard, orchestrator, redaction | G2 |
| PR-04 | Integrações/Finanças (8) | Calculadora Price, `FinanceAdapter`, `ManualFinanceAdapter`, HMAC webhook | G3 |
| PR-05 | Segurança/LGPD (6) | Cofre documental, magic bytes, portal OTP, ROPA, threat model | G4 |
| PR-06 | Frontend/UX (10) | UI01–UI22 (dashboard, inbox, funil, estoque, agenda, cofre, catálogo, etc.) | G4 |
| PR-07 | QA & Performance (8) | Testes unitários e matriz AC01–AC25 | G5 |
| PR-08 | DevOps/SRE & Docs (7) | Runbooks, observabilidade, checklist de homologação G6 | G5/G6 |
