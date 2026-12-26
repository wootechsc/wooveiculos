import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { canAccess, mapUpstreamRole } from "@/lib/auto/rbac";
import { redactSensitiveText } from "@/lib/auto/redaction";

export async function POST(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "sdr_control", action: "update", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão para retomar SDR.", requestId);
    }

    const body = await req.json().catch(() => null);
    const nextMode = ["shadow", "canary", "active"].includes(body?.mode) ? body.mode : "shadow";
    if (!body?.store_id || !body?.reason) {
      return autoError(422, "VALIDATION_ERROR", "store_id e reason são obrigatórios.", requestId);
    }

    const safeReason = redactSensitiveText(String(body.reason)).text.slice(0, 200);
    await ctx.supabase
      .from("auto_agent_configs")
      .update({ mode: nextMode, paused_reason: null, updated_by: ctx.userId, updated_at: new Date().toISOString() })
      .eq("account_id", ctx.accountId)
      .eq("store_id", body.store_id);

    await ctx.supabase.from("auto_audit_events").insert({
      account_id: ctx.accountId,
      store_id: body.store_id,
      correlation_id: requestId,
      actor_id: ctx.userId,
      actor_role: role,
      action: "agent.resume",
      resource_type: "auto_agent_configs",
      resource_id: body.store_id,
      redacted_diff: { mode: nextMode, reason: safeReason },
    });

    return autoOk({ mode: nextMode, store_id: body.store_id }, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
