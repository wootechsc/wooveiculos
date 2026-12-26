import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId, isUuid } from "@/lib/auto/api-helpers";
import { canAccess, mapUpstreamRole, sanitizeVehicleForRole } from "@/lib/auto/rbac";
import type { AutoVehicle } from "@/lib/auto/types";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Veículo não encontrado.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    const { data, error } = await ctx.supabase
      .from("auto_vehicles")
      .select("*")
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .maybeSingle();

    if (error || !data) return autoError(404, "NOT_FOUND", "Veículo não encontrado.", requestId);
    return autoOk(sanitizeVehicleForRole(data as AutoVehicle, role), requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Veículo não encontrado.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "inventory", action: "update", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão para atualizar veículo.", requestId);
    }

    const body = await req.json().catch(() => null);
    if (!body || !Number.isInteger(body.expected_price_version)) {
      return autoError(422, "VALIDATION_ERROR", "expected_price_version é obrigatório.", requestId);
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (Number.isInteger(body.price_cents) && body.price_cents > 0) {
      updates.price_cents = body.price_cents;
      updates.price_version = body.expected_price_version + 1;
    }
    if (typeof body.status === "string") {
      updates.status = body.status;
    }

    // Optimistic locking on price_version (AC04)
    const { data, error } = await ctx.supabase
      .from("auto_vehicles")
      .update(updates)
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .eq("price_version", body.expected_price_version)
      .select("*")
      .maybeSingle();

    if (error) return autoError(500, "DB_ERROR", "Erro ao atualizar veículo.", requestId);
    if (!data) return autoError(409, "VERSION_CONFLICT", "Versão de preço divergente. Recarregue e recalcule.", requestId);

    return autoOk(sanitizeVehicleForRole(data as AutoVehicle, role), requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
