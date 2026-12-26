# WooAuto — Gate G0: Auditoria e Inventário do Baseline WACRM

**Data:** 2026-12-26  
**Versão:** 1.0  
**Escopo:** Auditoria estática do repositório local `wacrm-main` (WACRM v0.8.0) antes das extensões WooAuto.  
**Licença upstream:** MIT — Copyright (c) 2026 Arnas Donauskas (`wacrm-main/LICENSE` preservado integralmente).

> [!IMPORTANT]
> O diretório `wacrm-main` foi fornecido como snapshot extraído (sem `.git` inicializado). Recomenda-se congelar o commit upstream real em uma branch `upstream-readonly` quando o repositório remoto for vinculado.

## 1. Ambiente de Runtime Verificado

| Item | Valor Observado | Requisito Upstream | Status |
|---|---|---|---|
| Node.js | `v22.17.1` | `>=22.12.0` | OK |
| npm | `11.12.1` | `packageManager: npm@10.9.9` | OK |
| Git | `2.55.0.windows.5` | Qualquer 2.x | OK |
| WACRM version | `0.8.0` | `0.8.0` | OK |
| Next.js | `16.4.6` (App Router + Turbopack) | `16.x` | OK |
| React | `19.2.4` | `19.x` | OK |
| TypeScript | `^6` (strict) | `strict: true` | OK |
| Tailwind CSS | `^4` | `4.x` | OK |
| Vitest | `^5.1.2` | `5.x` | OK |
| Supabase Migrations | **72 arquivos** (numeradas até `074`, lacunas `050` e `056`) | Preservar histórico | OK |

## 2. Inspeção Pontual de Código Crítico

### 2.1 `src/lib/ai/auto-reply.ts` (primeiras 120 linhas)
- Usa `supabaseAdmin()` para ler config, automações e conversa.
- Gates existentes preservados pelo WooAuto:
  - Prioriza fluxos determinísticos (`automations` ativas com `new_message_received` ou `keyword_match`).
  - Respeita `assigned_agent_id` (humano assume a thread).
  - Respeita `ai_autoreply_disabled` (handoff prévio / pausa).
  - Respeita `ai_reply_count >= config.autoReplyMaxPerConversation`.
  - Throttle por conta (`RATE_LIMITS.aiAutoReplyAccount`).
- **Extensão WooAuto:** substituir o disparo concorrente em `after()` por enfileiramento durável em `auto_outbox_events` / `auto_jobs` com lock por conversa e revogação atômica de leases no takeover humano.

### 2.2 `src/lib/auth/account.ts` (primeiras 120 linhas)
- Resolve `user`, `accountId`, `role` e `account` via Supabase SSR (`createClient()`).
- Encapsula `UnauthorizedError` (401) e `ForbiddenError` (403) em `toErrorResponse()`.
- **Extensão WooAuto:** camada `src/lib/auto/rbac.ts` adiciona escopo `group_id` / `store_id` e 10 perfis automotivos, mapeando `owner/admin/agent/viewer` sem elevação automática de privilégios.

### 2.3 `src/lib/ai/providers/openai-compatible.ts` (primeiras 120 linhas)
- Normaliza endpoint `/chat/completions`, valida HTTPS (HTTP apenas via `AI_PROVIDER_ALLOWED_PRIVATE_HOSTS`), bloqueia credenciais/query/hash na URL e usa `isDeliverableUrl` + `pinnedFetch` (anti-SSRF).
- Formato de resposta `choices[].message.content` + `usage` — **não presume suporte a native tool calling**.
- **Extensão WooAuto:** orquestrador SDR (`src/lib/auto/sdr-orchestrator.ts`) aceita JSON estruturado estrito (`{intent, next_state, tool, args, customer_reply, evidence_ids}`), valida fora do LLM via `policy-guard.ts` e opera em fallback determinístico/humano quando o provedor falha.

### 2.4 Migrations de Segurança Críticas (`069`, `072`, `074`)
- **`069_private_storage_buckets.sql`**: torna `avatars`, `flow-media` e `chat-media` privados e normaliza URLs via proxy `/api/media/...`. WooAuto adiciona `auto-vault-quarantine` como bucket estritamente privado (sem proxy público).
- **`072_same_account_row_links.sql`**: cria índice único composto `idx_contacts_id_account (id, account_id)` e FKs compostas em `conversations` e `deals` + triggers cross-account em `contact_tags` e `contact_custom_values`. WooAuto segue o mesmo padrão de FKs compostas `(id, account_id)` em **todas** as novas tabelas.
- **`074_hide_stored_secrets.sql`**: revoga `SELECT` amplo em `whatsapp_config`, `ai_configs` e `webhook_endpoints` e concede apenas colunas não secretas. WooAuto mantém `secret_ref` (nunca segredo em claro) em `auto_integration_configs`.

### 2.5 Lacunas de Numeração de Migrations
- Migrations presentes: `001`–`074` (72 arquivos).
- Lacunas observadas: `050`, `056`.
- **Decisão:** nenhuma migration histórica (`001`–`074`) é alterada. As migrations WooAuto iniciam em `075`:
  - `075_wooauto_core_hierarchy_and_inventory.sql`
  - `076_wooauto_agenda_finance_vault.sql`
  - `077_wooauto_sdr_outbox_audit_sales.sql`

## 3. Matriz Keep / Adapt / Add / Remove

| Área / Arquivo Upstream | Decisão | Justificativa & Trabalho WooAuto |
|---|---|---|
| `src/app/(dashboard)/inbox`, `src/lib/inbox`, `conversations` | **KEEP + ADAPT** | Reutilizar inbox WACRM; adicionar `/auto/inbox` com contexto de veículo e takeover atômico. |
| `src/app/(dashboard)/contacts`, `pipelines` | **KEEP + ADAPT** | Reutilizar contatos/negócios; adicionar `/auto/funil` automotivo com motivo de perda e aging. |
| `src/lib/whatsapp/*`, `src/app/api/whatsapp/*` | **KEEP** | Preservar Cloud API oficial, HMAC e templates. |
| `src/lib/automations/*`, `src/lib/flows/*` | **KEEP** | Preservar fluxos determinísticos existentes; evitar disputa entre dois bots. |
| `src/lib/ai/*` | **ADAPT** | Reaproveitar adapter OpenAI-compatible (FreeLLM), redaction e knowledge base sem PII; adicionar `src/lib/auto/sdr-*`. |
| `src/lib/auth/account.ts`, `migration 017` | **KEEP + ADAPT** | Preservar auth SSR; adicionar hierarquia `group/store` e matriz de 10 perfis. |
| `migrations 069, 072, 074` | **KEEP** | Preservar integralmente; replicar padrão composto nas migrations `075`–`077`. |
| `messages/pt.json`, `next.config.ts`, `Dockerfile` | **KEEP + ADAPT** | Preservar headers de segurança, i18n PT-BR e build standalone; adicionar rotas WooAuto. |
| `src/lib/auto/*`, `src/worker/wooauto-worker.ts` | **ADD** | Domínio automotivo, calculadora Price, policy guard, cofre, FinanceAdapter e worker durável. |
| `src/app/api/auto/v1/*` | **ADD** | Rotas REST internas versionadas sob `/api/auto/v1` (sem colidir com `/api/v1`). |
| `src/app/(dashboard)/auto/*`, `/portal/[token]`, `/catalogo` | **ADD** | Telas UI01–UI22 com identidade original WooAuto (navy/teal/ice-gray). |
| Remoções destrutivas | **NONE** | Nenhum arquivo upstream removido para garantir regressão AC01. |

## 4. Riscos Identificados e Mitigações

| Risco | Severidade | Mitigação Implementada |
|---|---|---|
| Execução concorrente de `npm ci` sem rede/cache local no ambiente | Média | Lógica de domínio e validação em TypeScript puro (zero novas dependências externas obrigatórias no núcleo). |
| FreeLLM sem suporte a native tool calling | Alta | Contrato JSON estruturado estrito + validação determinística fora do LLM + fallback humano. |
| Vazamento cross-tenant em novas tabelas | Crítica | FKs compostas `(id, account_id)` + RLS `WITH CHECK` + checagem explícita no servidor. |
| Duplo agendamento de visita/test-drive | Alta | Exclusion constraint `btree_gist` no Postgres + lock transacional + TTL de hold (5 min). |
| Documentos/CPF/renda expostos ao LLM ou vendedor | Crítica | Bucket privado `auto-vault-quarantine`, `redaction.ts`, snapshot de handoff redigido, step-up financeiro. |
| Simulação falsa de aprovação de crédito | Crítica | `ManualFinanceAdapter` nunca fabrica aprovação; apenas gera pacote/tarefa e registra protocolo oficial. |
| Ausência de módulos internos WooTech / credenciais bancárias | Média | Documentado explicitamente; nenhum conector bancário ou WooChat/NotasAI presumido como existente. |

## 5. Orçamento e Dependências FreeLLM

- Nenhuma chave de API paga ou provedor alternativo contratado sem autorização.
- Limites de budget por tenant/wallet, tokens, latência e chamadas modelados em `auto_agent_configs`.
- Modo inicial obrigatório: `shadow` (nenhum envio externo automático até revisão de amostra mínima de 100 interações).
