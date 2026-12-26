// ============================================================
// WooAuto RBAC — 10-role Matrix & Safe Upstream Mapping
// Permission = action + resource + tenant + store + scope
// Never elevates upstream roles automatically.
// ============================================================

import type { AutoRole, AutoVehicle, UpstreamRole } from "./types";

export type AutoResource =
  | "dashboard"
  | "inbox"
  | "funnel"
  | "inventory"
  | "inventory_cost"
  | "agenda"
  | "finance_status"
  | "finance_documents"
  | "handoff"
  | "sdr_control"
  | "settings"
  | "audit"
  | "privacy"
  | "saas_admin";

export type AutoAction = "read" | "create" | "update" | "delete" | "approve" | "pause";

type PermissionMap = Partial<Record<AutoResource, AutoAction[]>>;

const ROLE_PERMISSIONS: Record<AutoRole, PermissionMap> = {
  mega_admin: {
    dashboard: ["read"],
    settings: ["read", "update"],
    audit: ["read"],
    privacy: ["read"],
    saas_admin: ["read", "create", "update"],
    inventory: ["read"],
    inventory_cost: ["read"],
    // Note: NO automatic access to finance_documents!
  },
  super_admin: {
    dashboard: ["read"],
    inbox: ["read"],
    funnel: ["read"],
    inventory: ["read", "create", "update"],
    inventory_cost: ["read"],
    agenda: ["read", "update"],
    finance_status: ["read"],
    handoff: ["read", "approve"],
    sdr_control: ["read", "update", "pause"],
    settings: ["read", "update"],
    audit: ["read"],
    privacy: ["read", "approve"],
  },
  store_admin: {
    dashboard: ["read"],
    inbox: ["read", "create", "update"],
    funnel: ["read", "create", "update"],
    inventory: ["read", "create", "update", "delete"],
    inventory_cost: ["read"],
    agenda: ["read", "create", "update", "delete"],
    finance_status: ["read"],
    handoff: ["read", "create", "update", "approve"],
    sdr_control: ["read", "update", "pause"],
    settings: ["read", "update"],
    audit: ["read"],
  },
  sales_manager: {
    dashboard: ["read"],
    inbox: ["read", "create", "update"],
    funnel: ["read", "create", "update"],
    inventory: ["read"],
    inventory_cost: ["read"],
    agenda: ["read", "create", "update"],
    finance_status: ["read"],
    handoff: ["read", "create", "update", "approve"],
    sdr_control: ["read", "pause"],
  },
  seller: {
    dashboard: ["read"],
    inbox: ["read", "create", "update"],
    funnel: ["read", "create", "update"],
    inventory: ["read"],
    agenda: ["read", "create", "update"],
    finance_status: ["read"], // status & next action only!
    handoff: ["read", "update"],
  },
  finance_operator: {
    dashboard: ["read"],
    finance_status: ["read", "update"],
    finance_documents: ["read", "update", "approve"], // explicitly assigned cases only
    handoff: ["read"],
  },
  inventory_clerk: {
    dashboard: ["read"],
    inventory: ["read", "create", "update"],
    agenda: ["read"],
  },
  marketing: {
    dashboard: ["read"],
    inventory: ["read"],
    funnel: ["read"],
    // NO finance_documents, NO inventory_cost!
  },
  auditor_dpo: {
    dashboard: ["read"],
    audit: ["read"],
    privacy: ["read", "update", "approve"],
    sdr_control: ["read", "pause"],
  },
  agent_service_principal: {
    inventory: ["read"],
    agenda: ["read", "create"],
    finance_status: ["read"],
    handoff: ["create"],
    // Never reads finance_documents or inventory_cost!
  },
};

/**
 * Map upstream WACRM role to WooAuto role conservatively (never elevates).
 */
export function mapUpstreamRole(upstream: UpstreamRole): AutoRole {
  switch (upstream) {
    case "owner":
      return "store_admin";
    case "admin":
      return "sales_manager";
    case "agent":
      return "seller";
    case "viewer":
    default:
      return "marketing";
  }
}

export interface AccessCheckInput {
  role: AutoRole;
  resource: AutoResource;
  action: AutoAction;
  actorAccountId: string;
  targetAccountId: string;
  actorStoreIds?: string[];
  targetStoreId?: string;
}

export function canAccess(input: AccessCheckInput): boolean {
  // Hard tenant boundary (AC02)
  if (!input.actorAccountId || input.actorAccountId !== input.targetAccountId) {
    return false;
  }

  // Store boundary when scoped
  if (
    input.targetStoreId &&
    input.actorStoreIds &&
    input.role !== "mega_admin" &&
    input.role !== "super_admin" &&
    input.role !== "auditor_dpo" &&
    !input.actorStoreIds.includes(input.targetStoreId)
  ) {
    return false;
  }

  const allowed = ROLE_PERMISSIONS[input.role]?.[input.resource];
  return Array.isArray(allowed) && allowed.includes(input.action);
}

/**
 * Strip internal cost/margin fields from vehicle payloads for unauthorized roles.
 */
export function sanitizeVehicleForRole(
  vehicle: AutoVehicle,
  role: AutoRole,
): AutoVehicle {
  const canSeeCost = Boolean(
    ROLE_PERMISSIONS[role]?.inventory_cost?.includes("read"),
  );
  if (canSeeCost) return vehicle;
  const { cost_cents: _c, prep_cost_cents: _p, ...safe } = vehicle;
  return safe;
}
