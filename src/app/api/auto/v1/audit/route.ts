import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { canAccess, mapUpstreamRole } from "@/lib/auto/rbac";

export async function GET(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "audit", action: "read", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão para ler auditoria.", requestId);
    }

    const { data, error } = await ctx.supabase
      .from("auto_audit_events")
      .select("id, store_id, correlation_id, actor_id, actor_role, action, resource_type, resource_id, redacted_diff, created_at")
      .eq("account_id", ctx.accountId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) return autoError(500, "DB_ERROR", "Erro ao ler auditoria.", requestId);
    return autoOk({ items: data ?? [] }, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
