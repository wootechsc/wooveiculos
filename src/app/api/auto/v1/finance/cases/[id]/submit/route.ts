import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getIdempotencyKey, getRequestId, isUuid } from "@/lib/auto/api-helpers";
import { ManualFinanceAdapter } from "@/lib/auto/finance-adapter";

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = getRequestId(req);
  const { id } = await context.params;
  if (!isUuid(id)) return autoError(404, "NOT_FOUND", "Caso não encontrado.", requestId);

  const idempotencyKey = getIdempotencyKey(req);
  if (!idempotencyKey) return autoError(422, "MISSING_IDEMPOTENCY_KEY", "Header Idempotency-Key obrigatório.", requestId);

  try {
    const ctx = await getCurrentAccount();
    const { data: finCase } = await ctx.supabase
      .from("auto_finance_cases")
      .select("id, authorization_ref, state")
      .eq("id", id)
      .eq("account_id", ctx.accountId)
      .maybeSingle();

    if (!finCase) return autoError(404, "NOT_FOUND", "Caso financeiro não encontrado.", requestId);
    if (!finCase.authorization_ref) {
      return autoError(422, "AUTHORIZATION_REQUIRED", "Autorização explícita do cliente é obrigatória antes do envio.", requestId);
    }

    const { data: docs } = await ctx.supabase
      .from("auto_documents")
      .select("id")
      .eq("case_id", id)
      .eq("account_id", ctx.accountId)
      .in("scan_status", ["scanned", "validated"]);

    const docIds = (docs ?? []).map((d: { id: string }) => d.id);
    if (docIds.length === 0) {
      return autoError(422, "DOCUMENTS_REQUIRED", "Nenhum documento validado disponível para envio.", requestId);
    }

    const adapter = new ManualFinanceAdapter();
    const result = await adapter.submit(id, docIds, finCase.authorization_ref, idempotencyKey);

    await ctx.supabase.from("auto_finance_submissions").insert({
      account_id: ctx.accountId,
      case_id: id,
      provider: adapter.providerName,
      adapter_mode: result.adapterMode,
      external_ref: result.externalRef,
      normalized_status: result.status,
      idempotency_key: idempotencyKey,
    });

    return autoOk(result, requestId, 202);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
