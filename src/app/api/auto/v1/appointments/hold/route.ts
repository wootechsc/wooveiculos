import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getIdempotencyKey, getRequestId } from "@/lib/auto/api-helpers";

export async function POST(req: Request) {
  const requestId = getRequestId(req);
  const idempotencyKey = getIdempotencyKey(req);
  if (!idempotencyKey) return autoError(422, "MISSING_IDEMPOTENCY_KEY", "Header Idempotency-Key obrigatório.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const body = await req.json().catch(() => null);
    if (!body?.store_id || !body?.start_at || !body?.end_at) {
      return autoError(422, "VALIDATION_ERROR", "store_id, start_at e end_at são obrigatórios.", requestId);
    }

    const holdExpiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
    const { data, error } = await ctx.supabase
      .from("auto_appointments")
      .insert({
        account_id: ctx.accountId,
        store_id: body.store_id,
        vehicle_id: body.vehicle_id ?? null,
        resource_id: body.resource_id ?? null,
        seller_id: body.seller_id ?? null,
        deal_id: body.deal_id ?? null,
        appointment_type: body.appointment_type ?? "visita",
        start_at: body.start_at,
        end_at: body.end_at,
        status: "held",
        hold_expires_at: holdExpiresAt,
        idempotency_key: idempotencyKey,
      })
      .select("*")
      .single();

    if (error) return autoError(409, "SLOT_CONFLICT", "Horário indisponível ou já reservado.", requestId);
    return autoOk(data, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
