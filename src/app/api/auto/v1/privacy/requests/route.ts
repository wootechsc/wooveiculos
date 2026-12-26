import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { redactSensitiveText } from "@/lib/auto/redaction";

export async function POST(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const body = await req.json().catch(() => null);
    const allowed = ["access", "correction", "deletion", "portability", "opposition", "revoke_consent"];
    if (!body?.subject_ref || !allowed.includes(body?.request_type)) {
      return autoError(422, "VALIDATION_ERROR", "subject_ref e request_type válidos são obrigatórios.", requestId);
    }

    const protocol = `LGPD-${Date.now()}`;
    const { data, error } = await ctx.supabase
      .from("auto_privacy_requests")
      .insert({
        account_id: ctx.accountId,
        protocol_number: protocol,
        request_type: body.request_type,
        subject_ref: redactSensitiveText(String(body.subject_ref)).text,
        notes_redacted: body.notes ? redactSensitiveText(String(body.notes)).text : null,
        status: "received",
      })
      .select("id, protocol_number, request_type, status, created_at")
      .single();

    if (error) return autoError(500, "DB_ERROR", "Erro ao registrar solicitação LGPD.", requestId);
    return autoOk(data, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
