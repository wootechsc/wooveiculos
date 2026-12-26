# ADR-001: Preservar Monólito Modular Next.js/Supabase + Worker TypeScript Durável

- **Status:** Aceito (Gate G0)
- **Data:** 2026-12-26

## Contexto
O repositório base `wacrm-main` (v0.8.0) já fornece Next.js 16 (App Router), React 19, TypeScript 6, Tailwind 4, Supabase (Postgres/Auth/Storage/RLS), headers de segurança, criptografia AES-256-GCM e verificação HMAC de webhooks.

## Decisão
1. **Preservar** o monólito modular Next.js/Supabase sem introduzir NestJS, novo ORM ou microserviços prematuros.
2. **Adicionar** um worker TypeScript separado (`src/worker/wooauto-worker.ts`) usando **Postgres Outbox + Job Leasing** (`FOR UPDATE SKIP LOCKED` e recuperação de leases expirados).
3. Não adicionar Redis/BullMQ até que exista gargalo medido e ADR específico aprovado.
4. Todas as novas rotas REST ficam sob `/api/auto/v1`, mantendo `/api/v1` upstream intacto.

## Consequências
- Menor custo operacional e menor superfície de falha.
- Garantia transacional entre escrita de domínio e publicação de eventos (outbox transacional).
- Lock por conversa e revogação atômica de leases no takeover humano (AC07, AC21).
