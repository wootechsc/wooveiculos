DO $$
DECLARE
  v_mismatched INTEGER;
BEGIN
  -- Validate cross-account integrity before applying WooAuto hierarchies
  SELECT count(*) INTO v_mismatched
  FROM public.conversations c
  JOIN public.contacts ct ON ct.id = c.contact_id
  WHERE ct.account_id <> c.account_id;

  IF v_mismatched > 0 THEN
    RAISE EXCEPTION '% conversation(s) point to a contact of another account, so nothing was changed', v_mismatched
      USING ERRCODE = 'check_violation',
        HINT = 'List them with: SELECT c.id, c.account_id, c.contact_id FROM conversations c JOIN contacts ct ON ct.id = c.contact_id WHERE ct.account_id <> c.account_id; then point each one to a contact of its own account, or delete it together with its messages, and run this migration again.';
  END IF;
END
$$;

-- auto_groups: groups of accounts (concessionárias, grupos de lojas)
CREATE TABLE IF NOT EXISTS public.auto_groups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  account_count INTEGER DEFAULT 0,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_stores: individual lojas within a group
CREATE TABLE IF NOT EXISTS public.auto_stores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.auto_groups(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  cnpj TEXT,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_store_members: associação store <-> account (muitos-para-muitos)
CREATE TABLE IF NOT EXISTS public.auto_store_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id UUID REFERENCES public.auto_stores(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'viewer', -- owner/admin/agent/viewer
  joined_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  UNIQUE(store_id, account_id)
);

-- auto_vehicles: estoque de veículos (substitui/extende auto_vehicles upstream)
CREATE TABLE IF NOT EXISTS public.auto_vehicles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  store_id UUID REFERENCES public.auto_stores(id) ON DELETE SET NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  version TEXT,
  year_manuf INTEGER,
  year_model INTEGER,
  km INTEGER DEFAULT 0,
  fuel_type TEXT,
  transmission TEXT,
  condition TEXT DEFAULT 'used',
  status TEXT DEFAULT 'available', -- available/reserved/sold/transit
  price_cents BIGINT NOT NULL, -- preço em centavos (BRL)
  price_version TEXT NOT NULL, -- versão do preço para versionamento
  vinal UEID, -- VIN quando disponível, único por tenant
  acquisition_type TEXT DEFAULT 'purchase', -- purchase/consignment/trade-in
  acquired_at TIMESTAMPTZ,
  reserved_deal_id UUID, -- deal_id que possui reserva ativa
  CONSTRAINT uq_vehicle_vinal_account CHECK (vinal IS DISTINCT FROM account_id OR vinal IS NULL)
);

-- auto_vehicle_media: mídia associada a veículos
CREATE TABLE IF NOT EXISTS public.auto_vehicle_media (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID NOT NULL REFERENCES public.auto_vehicles(id) ON DELETE CASCADE,
  storage_ref TEXT NOT NULL, -- hash/key no bucket privado
  kind TEXT NOT NULL, -- image/video/pdf/360
  sort INTEGER DEFAULT 0,
  moderation_status TEXT DEFAULT 'pending', -- pending/approved/rejected
  visibility TEXT DEFAULT 'internal', -- internal/client/both
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_vehicle_price_history: histórico de preços por versão
CREATE TABLE IF NOT EXISTS public.auto_vehicle_price_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID NOT NULL REFERENCES public.auto_vehicles(id) ON DELETE CASCADE,
  cents BIGINT NOT NULL, -- preço em centavos nesta versão
  version TEXT NOT NULL, -- versão identificadora
  reason TEXT, -- reason for price change
  actor UUID, -- quem mudou o preço
  changed_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  UNIQUE(vehicle_id, version)
);

-- auto_inventory_events: eventos de inventário (arrivo, saída, reserva)
CREATE TABLE IF NOT EXISTS public.auto_inventory_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID NOT NULL REFERENCES public.auto_vehicles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL, -- arrival/price_change/reservation/transfer/sold
  reason TEXT,
  deal_id UUID, -- deal que originou o evento (se houver)
  actor UUID, -- quem gerou o evento
  hold_expires_at TIMESTAMPTZ, -- expiração de hold (TTL)
  created_at TIMESTAMPTZ DEFAULT timezone('utc', now())
);

-- auto_reservations: reservas ativas por unidade (TTL configurável)
CREATE TABLE IF NOT EXISTS public.auto_reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_id UUID NOT NULL REFERENCES public.auto_vehicles(id) ON DELETE CASCADE,
  deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
  held_by_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  hold_ttl_minutes INTEGER DEFAULT 5, -- TTL configurável (5 min padrão)
  held_at TIMESTAMPTZ DEFAULT timezone('utc', now()),
  expires_at TIMESTAMPTZ NOT NULL,
  released BOOLEAN DEFAULT FALSE,
  release_reason TEXT, -- 'timeout'/'human_takeover'/'sale'
  UNIQUE(vehicle_id) WHERE released = FALSE
);

-- add FK constraint to existing conversations if not exists (pattern from migration 072)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'conversations' AND constraint_name = 'conversations_contact_id_fkey'
  ) THEN
    ALTER TABLE public.conversations
      DROP CONSTRAINT IF EXISTS conversations_contact_id_fkey;
    ALTER TABLE public.conversations
      ADD CONSTRAINT conversations_contact_id_fkey
      FOREIGN KEY (contact_id, account_id)
      REFERENCES public.contacts(id, account_id) ON DELETE CASCADE;
  END IF;
END
$$;

-- add FK constraint to existing deals if not exists (pattern from migration 072)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'deals' AND constraint_name = 'deals_contact_id_fkey'
  ) THEN
    ALTER TABLE public.deals
      DROP CONSTRAINT IF EXISTS deals_contact_id_fkey;
    ALTER TABLE public.deals
      ADD CONSTRAINT deals_contact_id_fkey
      FOREIGN KEY (contact_id, account_id)
      REFERENCES public.contacts(id, account_id) ON DELETE SET NULL;
  END IF;
END
$$;

-- Replicate contact_tags same-account trigger from migration 072 pattern
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'contact_tags_same_account'
  ) THEN
    CREATE OR REPLACE FUNCTION public.contact_tags_same_account()
    RETURNS TRIGGER
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public
    AS $$
    DECLARE
      v_contact_account UUID;
      v_tag_account UUID;
    BEGIN
      SELECT account_id INTO v_contact_account FROM contacts WHERE id = NEW.contact_id;
      SELECT account_id INTO v_tag_account FROM tags WHERE id = NEW.tag_id;
      IF v_contact_account IS NULL OR v_tag_account IS NULL OR v_contact_account <> v_tag_account THEN
        RAISE EXCEPTION 'contact % and tag % belong to different accounts', NEW.contact_id, NEW.tag_id
          USING ERRCODE = 'check_violation';
      END IF;
      RETURN NEW;
    END
    $$;

    REVOKE ALL ON FUNCTION public.contact_tags_same_account() FROM PUBLIC, anon, authenticated;

    DROP TRIGGER IF EXISTS contact_tags_same_account ON public.contact_tags;
    CREATE TRIGGER contact_tags_same_account
      BEFORE INSERT OR UPDATE ON public.contact_tags
      FOR EACH ROW
      EXECUTE FUNCTION public.contact_tags_same_account();
  END IF;
END
$$;