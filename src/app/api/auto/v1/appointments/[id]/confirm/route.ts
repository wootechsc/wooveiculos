import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId, isUuid } from "@/lib/auto/api-helpers";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Agendamento não encontrado.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const body = await req.json().catch(() => null);
    if (!body || !Number.isInteger(body.expected_version) || !body.customer_confirmed_evidence) {
      return autoError(422, "VALIDATION_ERROR", "expected_version e customer_confirmed_evidence são obrigatórios.", requestId);
    }

    const { data, error } = await ctx.supabase
      .from("auto_appointments")
      .update({
        status: "confirmed",
        version: body.expected_version + 1,
        customer_confirmed_evidence: String(body.customer_confirmed_evidence),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .eq("status", "held")
      .eq("version", body.expected_version)
      .select("id, start_at, store_id, version, status")
      .maybeSingle();

    if (error) return autoError(500, "DB_ERROR", "Erro ao confirmar agendamento.", requestId);
    if (!data) return autoError(409, "HOLD_CONFLICT", "Hold expirado, já confirmado ou versão divergente.", requestId);

    return autoOk({ ok: true, appointment_id: data.id, start_at: data.start_at, store_id: data.store_id, source_version: data.version }, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
