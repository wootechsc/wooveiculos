import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId, isUuid } from "@/lib/auto/api-helpers";
import { canAccess, mapUpstreamRole } from "@/lib/auto/rbac";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Handoff não encontrado.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "handoff", action: "update", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão.", requestId);
    }

    const body = await req.json().catch(() => ({}));
    const action = body?.action === "reject" ? "rejected" : "accepted";

    const { data, error } = await ctx.supabase
      .from("auto_handoffs")
      .update({
        status: action,
        owner_user_id: action === "accepted" ? ctx.userId : null,
        accepted_at: action === "accepted" ? new Date().toISOString() : null,
        reject_reason: action === "rejected" ? String(body.reject_reason ?? "nao_informado") : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .select("*")
      .maybeSingle();

    if (error || !data) return autoError(404, "NOT_FOUND", "Handoff não encontrado.", requestId);
    return autoOk(data, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
