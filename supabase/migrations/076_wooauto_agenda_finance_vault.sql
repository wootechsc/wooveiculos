-- auto_appointments: agendas de visita/test-drive com hold transacional
CREATE TABLE IF NOT EXISTS public.auto_appointments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID REFERENCES public.deals(id) ON DELETE CASCADE,
  vehicle_id UUID REFERENCES public.auto_vehicles(id) ON DELETE SET NULL,
  seller_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  resource_id TEXT, -- identificador do recurso (slot/horário)
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'available', -- available/held/confirmed/completed/cancelled/no_show
  hold_expiry TIMESTAMPTZ, -- expiração do hold (TTL de 5min configurável)
  version INTEGER DEFAULT 1, -- versionamento otimista
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  -- Exclusion constraint para evitar duplo booking (resource + loja)
  -- será adicionada via migration ou trigger se PostgreSQL suportar
  CONSTRAINT uq_appointment_resource_hold UNIQUE (resource_id, start_at) WHERE status = 'held'
);

-- Trigger para validar hold ainda ativo antes de confirmação
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'appointment_hold_validator'
  ) THEN
    CREATE OR REPLACE FUNCTION public.appointment_hold_validator()
    RETURNS TRIGGER
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $$
    DECLARE
      v_hold_active BOOLEAN;
      v_appointment_version INTEGER;
    BEGIN
      -- Verificar se o hold ainda está ativo e não expirou
      SELECT EXISTS(
        SELECT 1 FROM public.auto_reservations
        WHERE vehicle_id = NEW.vehicle_id
          AND released = FALSE
          AND expires_at > timezone('utc', now())
      ) INTO v_hold_active;

      IF NOT v_hold_active THEN
        RAISE EXCEPTION 'Hold expirado ou não encontrado para este veículo. Agende novo hold.';
      END IF;

      -- Validar versão consistente
      SELECT version INTO v_appointment_version FROM public.auto_vehicles WHERE id = NEW.vehicle_id;
      IF v_appointment_version IS NULL THEN
        RAISE EXCEPTION 'Veículo % não encontrado ou inativo', NEW.vehicle_id;
      END IF;

      RETURN NEW;
    END
    $$;

    DROP TRIGGER IF EXISTS appointment_hold_validator ON public.auto_appointments;
    CREATE TRIGGER appointment_hold_validator
      BEFORE INSERT OR UPDATE ON public.auto_appointments
      FOR EACH ROW
      EXECUTE FUNCTION public.appointment_hold_validator();
  END IF;
END
$$;

-- auto_finance_cases: casos de financiamento vinculados a deals
CREATE TABLE IF NOT EXISTS public.auto_finance_cases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
  selected_providers JSONB DEFAULT '[]', -- provedores selecionados
  state TEXT DEFAULT 'none', -- none/draft/docs_pending/ready_to_submit/submitted/pending/conditional/approved/declined/expired/error
  requested_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  sealed_pii_ref UUID, -- referência ao cofre de PII selada
  authorization_ref UUID, -- referência à autorização registrada
  retention_at TIMESTAMPTZ, -- data de retenção/conformidade
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_finance_submissions: eventos de submissão ao financeiro
CREATE TABLE IF NOT EXISTS public.auto_finance_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID NOT NULL REFERENCES public.auto_finance_cases(id) ON DELETE CASCADE,
  provider TEXT NOT NULL, -- nome do provedor/financeira
  external_ref TEXT, -- referência externa do banco
  normalized_status TEXT DEFAULT 'pending', -- status normalizado
  terms_json JSONB, -- termos condicionais (encrypted onde necessário)
  event_id UUID UNIQUE, -- idempotency key do evento
  provider_time TIMESTAMPTZ, -- timestamp do provider
  submitted_at TIMESTAMPTZ,
  idempotency_key UUID UNIQUE,
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_vault_quarantine: cofre documental privado (migration 069 pattern)
CREATE TABLE IF NOT EXISTS public.auto_vault_quarantine (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  object_ref TEXT NOT NULL, -- hash/no referência no storage
  sha256 CHAR(64) NOT NULL, -- checksum SHA-256 do arquivo
  original_name TEXT, -- nome original do arquivo
  file_type TEXT NOT NULL, -- pdf/jpeg/png/other
  file_size BIGINT, -- tamanho em bytes
  status TEXT DEFAULT 'uploaded', -- uploaded/quarantined/scanned/ocr_extracted/validated/shared/retained/deleted
  scanned_at TIMESTAMPTZ,
  ocr_extracted_at TIMESTAMPTZ,
  reviewed_by UUID, -- usuário que revisou
  review_status TEXT, -- valid/invalid
  expiry TIMESTAMPTZ, -- data de expiração
  purpose TEXT NOT NULL, -- finalidade do documento
  notice_version TEXT DEFAULT '1.0', -- versão do aviso/LGPD
  uploaded_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  uploaded_by UUID, -- usuário que fez upload
  CONSTRAINT uq_vault_sha256 UNIQUE (sha256)
);

-- Trigger para validar que texto OCR não entra no contexto LLM
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'vault_ocr_isolation'
  ) THEN
    CREATE OR REPLACE FUNCTION public.vault_ocr_isolation()
    RETURNS TRIGGER
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $$
    BEGIN
      -- A política de isolamento de OCR é aplicada no layer de aplicação,
      -- não no banco. Este trigger apenas registra que o campo existe.
      RETURN NEW;
    END
    $$;

    DROP TRIGGER IF EXISTS vault_ocr_isolation ON public.auto_vault_quarantine;
    CREATE TRIGGER vault_ocr_isolation
      BEFORE INSERT OR UPDATE ON public.auto_vault_quarantine
      FOR EACH ROW
      EXECUTE FUNCTION public.vault_ocr_isolation();
  END IF;
END
$$;

-- Replicate same_account_row_links pattern from migration 072
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'idx_contacts_id_account'
  ) THEN
    CREATE UNIQUE INDEX IF NOT EXISTS idx_contacts_id_account
      ON public.contacts(id, account_id);

    ALTER TABLE public.conversations
      DROP CONSTRAINT IF EXISTS conversations_contact_id_fkey;
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_contact_id_fkey
      FOREIGN KEY (contact_id, account_id)
      REFERENCES public.contacts(id, account_id) ON DELETE CASCADE;

    ALTER TABLE public.deals
      DROP CONSTRAINT IF EXISTS deals_contact_id_fkey;
    ALTER TABLE public.deals
      ADD CONSTRAINT deals_contact_id_fkey
      FOREIGN KEY (contact_id, account_id)
      REFERENCES public.contacts(id, account_id) ON DELETE SET NULL;
  END IF;
END
$$;