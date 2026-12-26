-- ============================================================
-- WooAuto Synthetic Seed Data (DEV / STAGING ONLY — ZERO REAL PII)
-- Replace :account_id with a valid synthetic account UUID.
-- ============================================================

-- Example usage via psql:
-- psql "$DATABASE_URL" -v account_id="'00000000-0000-0000-0000-000000000001'" -f supabase/seed_wooauto_synthetic.sql

INSERT INTO public.auto_groups (id, account_id, name, plan_code)
VALUES ('10000000-0000-0000-0000-000000000001', :account_id, 'Grupo Exemplo WooAuto', 'pilot')
ON CONFLICT DO NOTHING;

INSERT INTO public.auto_stores (id, account_id, group_id, name, slug, timezone, address, max_discount_pct)
VALUES (
  '20000000-0000-0000-0000-000000000001',
  :account_id,
  '10000000-0000-0000-0000-000000000001',
  'Loja Centro',
  'loja-centro',
  'America/Sao_Paulo',
  'Av. Exemplo, 1000 — Centro',
  3.00
)
ON CONFLICT DO NOTHING;

INSERT INTO public.auto_vehicles (
  id, account_id, store_id, stock_code, vin, brand, model, version,
  year_manuf, year_model, km, fuel, transmission, color, body_type,
  condition, status, price_cents, price_version, inspection_status, warranty_notes
)
VALUES
  (
    '30000000-0000-0000-0000-000000000001', :account_id, '20000000-0000-0000-0000-000000000001',
    'WA-1001', '9BRSYNTHETIC004821', 'Toyota', 'Corolla', 'XEi 2.0 Flex',
    2022, 2023, 38000, 'flex', 'automatico', 'Prata', 'sedan',
    'seminovo', 'disponivel', 11990000, 3, 'revisado', 'Garantia de loja 90 dias'
  ),
  (
    '30000000-0000-0000-0000-000000000002', :account_id, '20000000-0000-0000-0000-000000000001',
    'WA-1002', '9BWSYNTHETIC001234', 'Volkswagen', 'Polo', 'TSI 1.0 Turbo',
    2022, 2022, 41500, 'flex', 'automatico', 'Branco', 'hatch',
    'seminovo', 'reservado', 8290000, 2, 'aprovado', 'Garantia de loja 90 dias'
  ),
  (
    '30000000-0000-0000-0000-000000000003', :account_id, '20000000-0000-0000-0000-000000000001',
    'WA-1003', '9BGSYNTHETIC009999', 'Chevrolet', 'Tracker', 'LTZ 1.0 Turbo 0 km',
    2026, 2026, 0, 'flex', 'automatico', 'Cinza', 'suv',
    '0km', 'em_transito', 14990000, 1, 'pendente', 'Garantia de fábrica'
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.auto_agent_configs (account_id, store_id, mode, canary_pct, prompt_version, policy_version)
VALUES (:account_id, '20000000-0000-0000-0000-000000000001', 'shadow', 0, 'v1.0.0', 'v1.0.0')
ON CONFLICT DO NOTHING;
