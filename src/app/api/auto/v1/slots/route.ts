import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";

export async function GET(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const url = new URL(req.url);
    const storeId = url.searchParams.get("store");

    let query = ctx.supabase
      .from("auto_appointments")
      .select("id, store_id, vehicle_id, seller_id, resource_id, start_at, end_at, status, appointment_type")
      .eq("account_id", ctx.accountId)
      .in("status", ["held", "confirmed"])
      .order("start_at", { ascending: true })
      .limit(100);

    if (storeId) query = query.eq("store_id", storeId);
    const { data, error } = await query;
    if (error) return autoError(500, "DB_ERROR", "Erro ao consultar agenda.", requestId);

    return autoOk({ occupied: data ?? [], timezone: "America/Sao_Paulo" }, requestId);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
