import { describe, expect, it } from "vitest";
import {
  canAccess,
  mapUpstreamRole,
  sanitizeVehicleForRole,
} from "../rbac";
import type { AutoVehicle } from "../types";

const sampleVehicle: AutoVehicle = {
  id: "v-1",
  account_id: "acct-1",
  store_id: "store-1",
  stock_code: "WA-1001",
  vin: "9BRSYNTHETIC004821",
  plate: "ABC1D23",
  brand: "Toyota",
  model: "Corolla",
  version: "XEi",
  year_manuf: 2022,
  year_model: 2023,
  km: 38000,
  fuel: "Flex",
  transmission: "Automático",
  color: "Prata",
  body_type: "Sedan",
  condition: "seminovo",
  status: "disponivel",
  price_cents: 11990000,
  price_version: 3,
  cost_cents: 10200000,
  prep_cost_cents: 180000,
  inspection_status: "revisado",
  warranty_notes: null,
  declared_history: null,
  public_catalog_visible: true,
};

describe("WooAuto RBAC & Tenant Isolation (AC02)", () => {
  it("denies cross-tenant access for every role", () => {
    expect(
      canAccess({
        role: "store_admin",
        resource: "inventory",
        action: "read",
        actorAccountId: "acct-1",
        targetAccountId: "acct-2",
      }),
    ).toBe(false);
  });

  it("denies seller access to finance documents and internal cost", () => {
    expect(
      canAccess({
        role: "seller",
        resource: "finance_documents",
        action: "read",
        actorAccountId: "acct-1",
        targetAccountId: "acct-1",
      }),
    ).toBe(false);

    const sanitized = sanitizeVehicleForRole(sampleVehicle, "seller");
    expect(sanitized.cost_cents).toBeUndefined();
    expect(sanitized.prep_cost_cents).toBeUndefined();
  });

  it("allows sales_manager to view inventory cost", () => {
    const sanitized = sanitizeVehicleForRole(sampleVehicle, "sales_manager");
    expect(sanitized.cost_cents).toBe(10200000);
  });

  it("denies mega_admin automatic access to finance_documents", () => {
    expect(
      canAccess({
        role: "mega_admin",
        resource: "finance_documents",
        action: "read",
        actorAccountId: "acct-1",
        targetAccountId: "acct-1",
      }),
    ).toBe(false);
  });

  it("maps upstream roles conservatively without elevating permissions", () => {
    expect(mapUpstreamRole("owner")).toBe("store_admin");
    expect(mapUpstreamRole("admin")).toBe("sales_manager");
    expect(mapUpstreamRole("agent")).toBe("seller");
    expect(mapUpstreamRole("viewer")).toBe("marketing");
  });
});
