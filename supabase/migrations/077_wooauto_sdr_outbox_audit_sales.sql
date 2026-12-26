-- auto_agent_runs: logs de execução do orquestrador SDR
CREATE TABLE IF NOT EXISTS public.auto_agent_runs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  state_version INTEGER DEFAULT 1, -- versão do estado durante o run
  prompt_model TEXT, -- modelo LLM usado
  prompt_version TEXT, -- versão do prompt
  policy_version TEXT DEFAULT '1.0.0', -- versão da policy aplicada
  input_hash CHAR(64), -- hash SHA-256 do input (sem PII em claro)
  output_summary TEXT, -- resumo redigido do output (sem segredos)
  result_status TEXT DEFAULT 'pending', -- ok/error/fallback_human
  evidence_ids UUID[], -- IDs de evidências coletadas
  idempotency_key UUID UNIQUE, -- chave de idempotência
  risk_level TEXT DEFAULT 'low', -- low_medium_high
  timeout_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_outbox_events: eventos de saída transacionais (Postgres outbox pattern)
CREATE TABLE IF NOT EXISTS public.auto_outbox_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  aggregate_id UUID NOT NULL, -- ID do aggregate afetado (conversation/deal/vehicle)
  aggregate_type TEXT NOT NULL, -- type of aggregate: conversation/deal/vehicle/quote
  event_type TEXT NOT NULL, -- type of event: handoff_created/quote_generated/appointment_confirmed etc.
  payload JSONB NOT NULL, -- dados do evento (minimizados, sem PII)
  status TEXT DEFAULT 'pending', -- pending/sent/failed/acked
  attempts INTEGER DEFAULT 0,
  lease_until TIMESTAMPTZ, -- expiração do lease para job worker
  delivered_at TIMESTAMPTZ,
  error_detail TEXT,
  event_version INTEGER DEFAULT 1,
  occurred_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  -- Idempotência: unique por aggregate + event_type + version
  UNIQUE(aggregate_id, event_type, aggregate_type, event_version)
);

-- Job leasing mechanism using FOR UPDATE SKIP LOCKED pattern
-- (Aplicado no worker, não como constraint DB, mas documentado):
--
-- SELECT * FROM auto_outbox_events
-- WHERE status = 'pending'
-- AND (lease_until IS NULL OR lease_until < timezone('utc', now()))
-- FOR UPDATE SKIP LOCKED
--
-- Quando um worker pega um lease:
--   UPDATE auto_outbox_events SET lease_until = timezone('utc', now()) + interval '30 minutes'
--   WHERE id = $1 AND lease_until IS NULL;
--
-- Se o job falhar ou cair em desuso, o lease expira e outro worker pode pegar.

-- auto_handoffs: handoffs estruturados para vendedores
CREATE TABLE IF NOT EXISTS public.auto_handoffs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  owner UUID REFERENCES public.accounts(id) ON DELETE SET NULL, -- vendedor atribuído
  snapshot_redacted JSONB, -- snapshot resumido e redigido da conversa
  evidence_refs UUID[], -- IDs de evidências/message_ids suportando o handoff
  due_at TIMESTAMPTZ, -- data/horário devido para ação
  accepted_at TIMESTAMPTZ, -- quando o vendedor aceitou
  reason TEXT, -- motivo do handoff (visita_confirmada/pede_negocio/ficha_enviada/solicitacao_humana)
  status TEXT DEFAULT 'pending', -- pending/accepted/rejected
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- Índices de performance para consultas por loja/conta
CREATE INDEX IF NOT EXISTS idx_auto_vehicles_account_store ON public.auto_vehicles(account_id, store_id);
CREATE INDEX IF NOT EXISTS idx_auto_vehicles_status ON public.auto_vehicles(status);
CREATE INDEX IF NOT EXISTS idx_auto_appointments_status ON public.auto_appointments(status);
CREATE INDEX IF NOT EXISTS idx_auto_appointments_start ON public.auto_appointments(start_at);
CREATE INDEX IF NOT EXISTS idx_auto_finance_cases_deal ON public.auto_finance_cases(deal_id);
CREATE INDEX IF NOT EXISTS idx_auto_finance_cases_state ON public.auto_finance_cases(state);
CREATE INDEX IF NOT EXISTS idx_auto_outbox_status ON public.auto_outbox_events(status, lease_until);
CREATE INDEX IF NOT EXISTS idx_auto_handoffs_status ON public.auto_handoffs(status);
CREATE INDEX IF NOT EXISTS idx_auto_handoffs_due ON public.auto_handoffs(due_at);

-- Policy RLS example template (será aplicado via supabase config)
-- Estes policies garantem isolamento por account/loja
--
-- POLICY: "Vendedores veem apenas veículos de sua loja"
-- CREATE POLICY "store_isolation_vehicles" ON public.auto_vehicles
--   FOR ALL USING (account_id = current_setting('app.account_id')::uuid);
--
-- POLICY: "Vendedores veem apenas agendas de sua loja"
-- CREATE POLICY "store_isolation_appointments" ON public.auto_appointments
--   FOR ALL USING (EXISTS (
--     SELECT 1 FROM public.auto_stores s
--     WHERE s.id = auto_appointments.store_id
--     AND s.account_id = current_setting('app.account_id')::uuid
--   ));

-- Redaction policy reminder (never send PII to LLM)
-- Verificar que auto_agent_runs.input_hash contém hash SHA-256,
-- nunca o conteúdo original com CPF, renda, documentos em claro.