import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";

export async function GET(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const { data, error } = await ctx.supabase
      .from("auto_finance_cases")
      .select("id, case_code, store_id, state, selected_providers, down_payment_cents, principal_cents, term_months, updated_at")
      .eq("account_id", ctx.accountId)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) return autoError(500, "DB_ERROR", "Erro ao listar casos financeiros.", requestId);
    return autoOk({ items: data ?? [] }, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}

export async function POST(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const body = await req.json().catch(() => null);
    if (!body?.store_id) return autoError(422, "VALIDATION_ERROR", "store_id é obrigatório.", requestId);

    const { data, error } = await ctx.supabase
      .from("auto_finance_cases")
      .insert({
        account_id: ctx.accountId,
        store_id: body.store_id,
        deal_id: body.deal_id ?? null,
        vehicle_id: body.vehicle_id ?? null,
        case_code: `F-${Date.now().toString().slice(-6)}`,
        selected_providers: Array.isArray(body.selected_providers) ? body.selected_providers : ["manual"],
        state: "draft",
      })
      .select("id, case_code, state, selected_providers, created_at")
      .single();

    if (error) return autoError(500, "DB_ERROR", "Erro ao criar caso financeiro.", requestId);
    return autoOk(data, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
