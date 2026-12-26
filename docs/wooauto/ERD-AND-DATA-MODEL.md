# WooAuto — ERD e Modelo de Dados

Todas as entidades WooAuto estendem o tenant upstream `account_id` do WACRM (sem duplicar `accounts`, `contacts`, `deals`, `conversations` ou `messages`).  
Valores monetários em **BRL centavos (`bigint`)**, timestamps em **`timestamptz` (UTC)**, fuso horário por loja em `auto_stores.timezone`.

```mermaid
erDiagram
  accounts ||--o{ auto_groups : owns
  accounts ||--o{ auto_stores : owns
  auto_groups ||--o{ auto_stores : groups
  auto_stores ||--o{ auto_store_members : assigns
  auto_stores ||--o{ auto_vehicles : stocks
  auto_vehicles ||--o{ auto_vehicle_media : has
  auto_vehicles ||--o{ auto_vehicle_price_history : versions
  auto_vehicles ||--o{ auto_inventory_events : tracks
  auto_vehicles ||--o{ auto_vehicle_reservations : reserves
  deals ||--o{ auto_quotes : quotes
  deals ||--o{ auto_tradeins : tradein
  deals ||--o{ auto_appointments : schedules
  auto_vehicles ||--o{ auto_appointments : booked_for
  deals ||--o{ auto_finance_cases : financing
  auto_finance_cases ||--o{ auto_finance_submissions : submits
  auto_finance_submissions ||--o{ auto_finance_events : events
  auto_finance_cases ||--o{ auto_document_portal_links : portal_links
  auto_finance_cases ||--o{ auto_document_requests : requests
  auto_document_requests ||--o{ auto_documents : stores
  deals ||--o{ auto_handoffs : hands_off
  conversations ||--o{ auto_agent_runs : executes
  auto_agent_runs ||--o{ auto_agent_actions : invokes
```

## Invariantes de Integridade
- **FKs compostas `(id, account_id)`** replicando o padrão da migration `072_same_account_row_links.sql`.
- **RLS estrito** (`SELECT`, `INSERT`, `UPDATE`, `DELETE` com `WITH CHECK`) validando membership e escopo de loja.
- **VIN único por tenant** (quando não nulo) para unidades físicas.
- **Uma reserva ativa por veículo** garantida por índice único parcial (`WHERE status IN ('held', 'confirmed')`).
- **Sem duplo agendamento**: constraint de exclusão `btree_gist` em `tstzrange(start_at, end_at)` para recurso/loja e veículo/vendedor em holds/confirmações ativas.
- **Custo interno restrito**: colunas de custo/margem visíveis apenas a papéis autorizados (`admin`, `sales_manager`, `mega_admin`, `super_admin`).
- **Append-only**: `auto_audit_events`, `auto_ledger_entries` e `auto_access_logs` não aceitam mutação destrutiva.
