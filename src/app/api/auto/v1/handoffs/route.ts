import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { canAccess, mapUpstreamRole } from "@/lib/auto/rbac";
import { sanitizeSnapshotObject } from "@/lib/auto/redaction";

export async function GET(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "handoff", action: "read", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão.", requestId);
    }

    const { data, error } = await ctx.supabase
      .from("auto_handoffs")
      .select("*")
      .eq("account_id", ctx.accountId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) return autoError(500, "DB_ERROR", "Erro ao listar handoffs.", requestId);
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
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "handoff", action: "create", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão para gerar handoff.", requestId);
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.store_id || !body.reason) {
      return autoError(422, "VALIDATION_ERROR", "store_id e reason são obrigatórios.", requestId);
    }

    // Strip CPF, income, attachments and sensitive strings (AC15)
    const cleanSnapshot = sanitizeSnapshotObject(body.snapshot ?? {});

    const { data, error } = await ctx.supabase
      .from("auto_handoffs")
      .insert({
        account_id: ctx.accountId,
        store_id: body.store_id,
        deal_id: body.deal_id ?? null,
        contact_id: body.contact_id ?? null,
        reason: String(body.reason),
        snapshot_redacted: cleanSnapshot,
        evidence_message_ids: Array.isArray(body.evidence_message_ids) ? body.evidence_message_ids : [],
        status: "pending",
      })
      .select("*")
      .single();

    if (error) return autoError(500, "DB_ERROR", "Erro ao criar handoff.", requestId);
    return autoOk(data, requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
