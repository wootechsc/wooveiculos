import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getIdempotencyKey, getRequestId } from "@/lib/auto/api-helpers";

export async function POST(req: Request) {
  const requestId = getRequestId(req);
  const idempotencyKey = getIdempotencyKey(req);
  if (!idempotencyKey) return autoError(422, "MISSING_IDEMPOTENCY_KEY", "Header Idempotency-Key obrigatório.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const body = await req.json().catch(() => null);
    if (!body?.vehicle_id || !Number.isInteger(body?.expected_price_version)) {
      return autoError(422, "VALIDATION_ERROR", "vehicle_id e expected_price_version obrigatórios.", requestId);
    }

    const { data: vehicle } = await ctx.supabase
      .from("auto_vehicles")
      .select("id, store_id, status, price_cents, price_version")
      .eq("id", body.vehicle_id)
      .eq("account_id", ctx.accountId)
      .maybeSingle();

    if (!vehicle) return autoError(404, "NOT_FOUND", "Veículo não encontrado.", requestId);
    if (vehicle.status === "vendido" || vehicle.status === "indisponivel") {
      return autoError(409, "VEHICLE_UNAVAILABLE", "Veículo indisponível para cotação.", requestId);
    }
    if (vehicle.price_version !== body.expected_price_version) {
      return autoError(409, "PRICE_VERSION_CONFLICT", "Preço atualizado. Recalcule com a versão vigente.", requestId);
    }

    const discountCents = Math.max(0, Number(body.discount_cents ?? 0));
    const finalPriceCents = Number(vehicle.price_cents) - discountCents;
    if (finalPriceCents <= 0) return autoError(422, "INVALID_DISCOUNT", "Desconto inválido.", requestId);

    const discountPct = (discountCents / Number(vehicle.price_cents)) * 100;
    const requiresApproval = discountPct > 3;

    const { data, error } = await ctx.supabase
      .from("auto_quotes")
      .insert({
        account_id: ctx.accountId,
        store_id: vehicle.store_id,
        vehicle_id: vehicle.id,
        deal_id: body.deal_id ?? null,
        price_version: vehicle.price_version,
        base_price_cents: vehicle.price_cents,
        discount_cents: discountCents,
        final_price_cents: finalPriceCents,
        requires_manager_approval: requiresApproval,
        status: requiresApproval ? "pending_approval" : "active",
        expires_at: new Date(Date.now() + 24 * 3600_000).toISOString(),
        idempotency_key: idempotencyKey,
      })
      .select("*")
      .single();

    if (error) return autoError(409, "CONFLICT", "Erro ao criar cotação.", requestId);
    return autoOk(data, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
