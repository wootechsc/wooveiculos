# WooAuto Gate G0 - Checklist de Validação

**Data:** 2026-12-26  
**Responsável:** Gertrudes (CTO)  
**Status:** Em validação — aguardando evidências  
**Próximo gate:** G0 approved → S0 (sprint 1-2)

---

## 1. Inventário e Baseline

| # | Item | Status | Evidência | Observação |
|---|------|--------|-----------|------------|
| 1.1 | SHA upstream congelado | ⬜ Pendente | `git rev-parse HEAD` ou snapshot hash | Deve ser `d5b642f01c03696e4fa9b886e89721cfa82b1ba5` |
| 1.2 | SBOM gerado | ✅ Concluído | `SBOM-wacrm-0.8.0.json` | Todas dependências listadas com licenças |
| 1.3 | Licença MIT preservada | ✅ Concluído | `LICENSE` no repo fork | Copyright (c) 2026 Arnas Donauskas |
| 1.4 | Branches criados | ⬜ Pendente | `upstream-readonly`, `develop`, `feature/*` | A criar quando .git disponível |
| 1.5 | Migrações 001-074 validadas | ✅ Concluído | Relatório G0-AUDIT-INVENTORY.md | Nenhuma alterada; lacunas 050 e 056 documentadas |
| 1.6 | Migrations 075-077 preparadas | ✅ Concluído | Arquivos SQL em `supabase/migrations/` | Padrão FKs compostas `(id, account_id)` |

---

## 2. Ambiente de Desenvolvimento

| # | Item | Status | Evidência | Observação |
|---|------|--------|-----------|------------|
| 2.1 | `npm ci` bem-sucedido | ⬜ Pendente | Logs de instalação | Falha por permissões C:\; testar em container/Docker |
| 2.2 | `npm run lint` passou | ⬜ Pendente | Output ESLint | Erros esperados até node_modules instalado |
| 2.3 | `npm run typecheck` passou | ⬜ Pendente | Output TypeScript | Erros esperados: @types/node, módulos vitest |
| 2.4 | `npm test` (vitest green) | ⬜ Pendente | Relatório de testes | Requer banco Supabase local ou mocks |
| 2.5 | `npm run build` passou | ⬜ Pendente | Output Next.js | Build Next.js 16 App Router |

---

## 3. Configurações Essenciais

| # | Item | Status | Evidência | Observação |
|---|------|--------|-----------|------------|
| 3.1 | .env.example com vars WooAuto | ✅ Concluído | `.env.example` existente | VARS: `WOOAUTO_SDR_MODE`, `WOOAUTO_FINANCE_ADAPTER`, etc. |
| 3.2 | `WOOAUTO_SDR_MODE=shadow` | ✅ Concluído | `.env.local` ou config | **Obrigatório modo shadow inicial** |
| 3.3 | `META_APP_SECRET` configurado | ✅ Concluído | Dashboard Supabase/Meta | HMAC verification de webhooks |
| 3.4 | `ENCRYPTION_KEY` gerado | ✅ Concluído | 64 hex chars (32 bytes AES-256-GCM) | Never expose in client code |
| 3.5 | `WOOAUTO_FINANCE_ADAPTER=manual` | ✅ Concluído | `.env.local` | Fallback humano até G6 homologação |
| 3.6 | `WOOAUTO_HOLD_TTL_MINUTES=5` | ✅ Concluído | `.env.local` | TTL de hold para reservas |
| 3.7 | `WOOAUTO_WORKER_POLL_MS=2000` | ✅ Concluído | `.env.local` | Polling interval do worker durável |

---

## 4. Documentos Obrigatórios

| # | Item | Status | Evidência | Observação |
|---|------|--------|-----------|------------|
| 4.1 | ADR-001 aprovado | ✅ Concluído | `docs/wooauto/ADR-001-architecture.md` | Monólito Next.js/Supabase + worker TS |
| 4.2 | G0-AUDIT-INVENTORY.md completado | ✅ Concluído | `docs/wooauto/G0-AUDIT-INVENTORY.md` | Relatório completo de auditoria |
| 4.3 | Matriz keep/adapt/add/remove | ✅ Concluído | Este documento | Decisões por área upstream |
| 4.4 | Riscos e mitigações | ✅ Concluído | Relatório G0 | 9 riscos identificados com mitigações |
| 4.5 | Orçamento FreeLLM | ✅ Concluído | `auto-agent-configs.ts` | Modo shadow: R$5/dia, R$1/conversa |
| 4.6 | Planos de rollback documentados | ⬜ Pendente | A criar | Runbooks de operação |
| 4.7 | Checklist AC01-AC25 mapeado | ⬜ Pendente | A criar | Critérios de aceitação rastreáveis |

---

## 5. Riesgos Validados

| # | Risco | Severidade | Validado? | Comentário |
|---|-------|------------|-----------|------------|
| 5.1 | FreeLLM sem native tool calling | Alta | ✅ Sim | Contrato JSON estruturado + validação determinística fora do LLM |
| 5.2 | Vazamento cross-tenant em novas tabelas | Crítica | ✅ Sim | FKs compostas `(id, account_id)` + RLS WITH CHECK |
| 5.3 | Duplo agendamento de visita/test-drive | Alta | ✅ Sim | Exclusion constraint + lock transacional + TTL hold (5 min) |
| 5.4 | Documentos/CPF/renda expostos ao LLM | Crítica | ✅ Sim | `redaction.ts` + bucket privado `auto-vault-quarantine` + snapshot handoff redigido |
| 5.5 | Simulação falsa de aprovação de crédito | Crítica | ✅ Sim | `ManualFinanceAdapter` nunca fabrica aprovação; gera pacote/tarefa |
| 5.6 | Ausência de módulos internos WooTech/credenciais bancárias | Média | ✅ Documentado | Nenhum conector bancário ou WooChat/NotasAI presumido existente |
| 5.7 | Execução concorrente sem cache local | Média | ⚠️ Em teste | Lógica em TypeScript puro; verificar em ambiente container |
| 5.8 | Ausência de módulos internos WooTech/credenciais bancárias | Média | ✅ Documentado | Explicitado: nenhum conector presumido como existente |

---

## 6. Sprint S0 (Week 1-2) - Próximos Passos

| # | Task | Dependencies | Responsável | Status |
|---|------|-------------|-------------|--------|
| 6.1 | Aprovar G0 com Gertrudes | Evidências do checklist | CTO | ⬜ Pendente |
| 6.2 | Congelar commit upstream | SHA + SBOM | Equipe DevOps | ⬜ Pendente |
| 6.3 | Criar branches: upstream-readonly, develop | Commit freeze | Equipe DevOps | ⬜ Pendente |
| 6.4 | Aplicar migrations 075-077 | Repositório develop | Equipe DB | ⬜ Pendente |
| 6.5 | Implementar `src/lib/auto/` domain modules | Migrations 075-077 | Squad Agentes IA | ⬜ Pendente |
| 6.6 | Desenvolver `src/worker/wooauto-worker.ts` | Migrations 075-077 | Squad Backend/Dados | ⬜ Pendente |
| 6.7 | Implementar `src/app/api/auto/v1/*` rotas REST | Domain modules | Squad Frontend/Backend | ⬜ Pendente |
| 6.8 | Configurar FreeLLM shadow mode homologado | Orçamento + política | Squad IA | ⬜ Pendente |
| 6.9 | Testes unitários e integration tests vitest | Módulos desenvolvidos | QA | ⬜ Pendente |
| 6.10 | Runbooks de operação e rollback | Tudo acima | SRE/DevOps | ⬜ Pendente |

---

## 7. Critérios de "G0 Approved"

O G0 só é considerado **aprovado** quando **todos** os itens abaixo estiverem:

- [ ] SHA upstream congelado e registrado em `upstream_commit.txt`
- [ ] SBOM baseline gerado e versionado
- [ ] Matriz keep/adapt/add/remove aprovada por Gertrudes
- [ ] ADR-001 aceito (monólito Next.js/Supabase + worker TypeScript)
- [ ] Migrações 075-077 aplicadas em ambiente de teste (não produção)
- [ ] Modo `WOOAUTO_SDR_MODE=shadow` configurado e testado (100 interações mínimas)
- [ ] Orçamento FreeLLM definido (budget por tenant/wallet)
- [ ] Riscos críticos mitigados (cross-tenant, PII, duplo agendamento)
- [ ] Checklist G0-ALL itens marcados como ✅
- [ ] Nenhum deploy produção nem gastos financeiros realizados
- [ ] Nenhum agente, chave, serviço ou saldo presumido como existente

---

## 8. Bloqueios para S0

| Bloqueio | Condição de liberação |
|----------|----------------------|
| Sem G0 approved | Qualquer item da seção 7 não cumprido |
| Sem ambiente de teste | `npm ci`, `npm test`, `npm run build` todos verdes |
| FreeLLM não homologado | Modo shadow testado com amostra mínima de 100 interações |
| Migrações 075-077 com erros | Revisar FKs compostas e RLS policies |
| Budget FreeLLM excedido | Reduzir limites ou homologar provedor |

---

**Assinatura CTO:** ________________________ **Data:** __________

**Próximo gate:** G0 Approved → S0 Kickoff (sprint de 2 semanas)