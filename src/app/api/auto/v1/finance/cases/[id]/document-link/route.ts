import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId, isUuid } from "@/lib/auto/api-helpers";
import { DEFAULT_PORTAL_TTL_MINUTES, generatePortalToken } from "@/lib/auto/vault";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Caso não encontrado.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const { token, tokenHash } = generatePortalToken();
    const expiresAt = new Date(Date.now() + DEFAULT_PORTAL_TTL_MINUTES * 60_000).toISOString();

    const { error } = await ctx.supabase
      .from("auto_document_portal_links")
      .insert({
        account_id: ctx.accountId,
        case_id: id,
        token_hash: tokenHash,
        expires_at: expiresAt,
      });

    if (error) return autoError(404, "NOT_FOUND", "Caso financeiro não encontrado.", requestId);

    // Return raw token ONCE — DB stores ONLY the SHA-256 hash. Never puts CPF in URL.
    return autoOk({ portal_path: `/portal/${token}`, expires_at: expiresAt, ttl_minutes: DEFAULT_PORTAL_TTL_MINUTES }, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
