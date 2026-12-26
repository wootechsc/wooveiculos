// ============================================================
// WooAuto Core Types & Contracts
// Monetary values are ALWAYS integer BRL cents (never floats).
// ============================================================

export type AutoRole =
  | "mega_admin"
  | "super_admin"
  | "store_admin"
  | "sales_manager"
  | "seller"
  | "finance_operator"
  | "inventory_clerk"
  | "marketing"
  | "auditor_dpo"
  | "agent_service_principal";

export type UpstreamRole = "owner" | "admin" | "agent" | "viewer";

export type OpportunityState =
  | "NEW"
  | "CONTACTED"
  | "QUALIFYING"
  | "VEHICLE_SELECTED"
  | "NEGOTIATING"
  | "READY_HANDOFF"
  | "HUMAN_ACTIVE"
  | "NURTURE"
  | "WON"
  | "LOST";

export type ConversationMode = "ai_active" | "paused" | "human" | "closed";

export type VisitFlag =
  | "none"
  | "held"
  | "confirmed"
  | "completed"
  | "no_show"
  | "cancelled";

export type FinanceFlag =
  | "none"
  | "draft"
  | "docs_pending"
  | "ready_to_submit"
  | "submitted"
  | "pending"
  | "conditional"
  | "approved"
  | "declined"
  | "expired"
  | "error";

export type SdrMode = "off" | "shadow" | "canary" | "active";

export type VehicleStatus =
  | "em_preparacao"
  | "em_transito"
  | "disponivel"
  | "reservado"
  | "vendido"
  | "indisponivel";

export type VehicleCondition = "0km" | "seminovo" | "usado";

export type DocumentScanStatus =
  | "uploaded"
  | "quarantined"
  | "scanned"
  | "ocr_extracted"
  | "needs_review"
  | "validated"
  | "shared"
  | "retained"
  | "deleted"
  | "rejected";

export type PolicyDecision = "allowed" | "denied" | "needs_human";

export type SdrSpecialist =
  | "router"
  | "estoque"
  | "comercial"
  | "credito"
  | "agenda"
  | "followup"
  | "handoff"
  | "auditor";

export interface AutoApiError {
  code: string;
  message: string;
  request_id: string;
}

export interface AutoVehicle {
  id: string;
  account_id: string;
  store_id: string;
  stock_code: string;
  vin: string | null;
  plate: string | null;
  brand: string;
  model: string;
  version: string;
  year_manuf: number;
  year_model: number;
  km: number;
  fuel: string;
  transmission: string;
  color: string | null;
  body_type: string | null;
  condition: VehicleCondition;
  status: VehicleStatus;
  price_cents: number;
  price_version: number;
  cost_cents?: number | null; // stripped for unauthorized roles
  prep_cost_cents?: number;
  inspection_status: "pendente" | "revisado" | "aprovado" | "ressalva";
  warranty_notes: string | null;
  declared_history: string | null;
  public_catalog_visible: boolean;
  photo_label?: string;
}

export interface ToolCallEnvelope<TArgs = Record<string, unknown>> {
  request_id: string;
  tool_name: string;
  actor: string;
  tenant_id: string;
  store_id: string;
  schema_version: string;
  policy_version: string;
  idempotency_key: string;
  timestamp: string;
  risk_level: "low" | "medium" | "high";
  timeout_ms: number;
  args: TArgs;
}

export interface ToolResultEnvelope<TData = unknown> {
  status: "ok" | "error" | "denied" | "needs_human";
  error_code?: string;
  data?: TData;
  source_id?: string;
  source_version?: string | number;
  observed_at: string;
  retryable: boolean;
}

export interface HandoffContract {
  handoff_id: string;
  account_id: string;
  store_id: string;
  deal_id: string | null;
  contact_id: string | null;
  vehicle_ids: string[];
  price_versions: Record<string, number>;
  confirmed_needs: string[];
  explicit_interest: boolean;
  origin: string;
  declared_budget_range: string | null;
  payment_method: "avista" | "financiado" | "troca_mais_diferenca" | "indefinido";
  tradein_pending: boolean;
  visit_id: string | null;
  visit_status: VisitFlag;
  visit_at: string | null;
  finance_case_id: string | null;
  finance_status: FinanceFlag;
  finance_valid_until: string | null;
  summary_redacted: string;
  evidence_message_ids: string[];
  promises_made: string[];
  objections: string[];
  next_action: string;
  owner_user_id: string | null;
  due_at: string | null;
  risk_flags: string[];
}
