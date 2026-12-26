import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId, isUuid } from "@/lib/auto/api-helpers";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Caso não encontrado.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const { data, error } = await ctx.supabase
      .from("auto_finance_cases")
      .select("id, case_code, state, selected_providers, updated_at")
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .maybeSingle();

    if (error || !data) return autoError(404, "NOT_FOUND", "Caso não encontrado.", requestId);
    return autoOk(data, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
