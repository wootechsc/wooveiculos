import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getIdempotencyKey, getRequestId, isUuid } from "@/lib/auto/api-helpers";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Veículo não encontrado.", requestId);

  const idempotencyKey = getIdempotencyKey(req);
  if (!idempotencyKey) return autoError(422, "MISSING_IDEMPOTENCY_KEY", "Header Idempotency-Key obrigatório.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const body = await req.json().catch(() => ({}));
    const ttlMinutes = Math.min(60, Math.max(5, Number(body?.ttl_minutes ?? 15)));
    const holdExpiresAt = new Date(Date.now() + ttlMinutes * 60_000).toISOString();

    const { data: vehicle } = await ctx.supabase
      .from("auto_vehicles")
      .select("id, store_id, status, price_version")
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .maybeSingle();

    if (!vehicle) return autoError(404, "NOT_FOUND", "Veículo não encontrado.", requestId);
    if (vehicle.status !== "disponivel") {
      return autoError(409, "VEHICLE_UNAVAILABLE", "Unidade não está disponível para reserva.", requestId);
    }

    const { data, error } = await ctx.supabase
      .from("auto_vehicle_reservations")
      .insert({
        account_id: ctx.accountId,
        store_id: vehicle.store_id,
        vehicle_id: vehicle.id,
        deal_id: body?.deal_id ?? null,
        status: "held",
        hold_expires_at: holdExpiresAt,
        price_version_at_hold: vehicle.price_version,
        actor_user_id: ctx.userId,
        idempotency_key: idempotencyKey,
      })
      .select("*")
      .single();

    if (error) return autoError(409, "RESERVATION_CONFLICT", "Já existe reserva ativa para este veículo.", requestId);
    return autoOk(data, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
