import { getCurrentAccount, UnauthorizedError, ForbiddenError } from "@/lib/auth/account";
import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { canAccess, mapUpstreamRole, sanitizeVehicleForRole } from "@/lib/auto/rbac";
import type { AutoVehicle } from "@/lib/auto/types";

export async function GET(req: Request) {
  const requestId = getRequestId(req);
  try {
    const ctx = await getCurrentAccount();
    const role = mapUpstreamRole(ctx.role);
    if (!canAccess({ role, resource: "inventory", action: "read", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão para listar estoque.", requestId);
    }

    const url = new URL(req.url);
    const store = url.searchParams.get("store");
    const status = url.searchParams.get("status");
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? "50")));

    let query = ctx.supabase
      .from("auto_vehicles")
      .select("*")
      .eq("account_id", ctx.accountId)
      .order("updated_at", { ascending: false })
      .limit(limit);

    if (store) query = query.eq("store_id", store);
    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) return autoError(500, "DB_ERROR", "Erro ao consultar estoque.", requestId);

    const safe = ((data ?? []) as AutoVehicle[]).map((v) => sanitizeVehicleForRole(v, role));
    return autoOk({ items: safe }, requestId);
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
    if (!canAccess({ role, resource: "inventory", action: "create", actorAccountId: ctx.accountId, targetAccountId: ctx.accountId })) {
      return autoError(403, "FORBIDDEN", "Sem permissão para cadastrar veículo.", requestId);
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.store_id || !body.brand || !body.model || !Number.isInteger(body.price_cents) || body.price_cents <= 0) {
      return autoError(422, "VALIDATION_ERROR", "Campos obrigatórios inválidos (store_id, brand, model, price_cents).", requestId);
    }

    const { data, error } = await ctx.supabase
      .from("auto_vehicles")
      .insert({
        account_id: ctx.accountId,
        store_id: body.store_id,
        stock_code: body.stock_code ?? `WA-${Date.now()}`,
        vin: body.vin ?? null,
        plate: body.plate ?? null,
        brand: String(body.brand),
        model: String(body.model),
        version: String(body.version ?? ""),
        year_manuf: Number(body.year_manuf ?? new Date().getFullYear()),
        year_model: Number(body.year_model ?? new Date().getFullYear()),
        km: Math.max(0, Number(body.km ?? 0)),
        fuel: String(body.fuel ?? "flex"),
        transmission: String(body.transmission ?? "automatico"),
        condition: body.condition ?? "seminovo",
        status: body.status ?? "disponivel",
        price_cents: body.price_cents,
        price_version: 1,
      })
      .select("*")
      .single();

    if (error) return autoError(409, "CONFLICT", "Não foi possível cadastrar o veículo (verifique VIN/código duplicado).", requestId);
    return autoOk(sanitizeVehicleForRole(data as AutoVehicle, role), requestId, 201);
  } catch (err) {
    if (err instanceof UnauthorizedError) return autoError(401, "UNAUTHORIZED", "Não autenticado.", requestId);
    if (err instanceof ForbiddenError) return autoError(403, "FORBIDDEN", "Acesso negado.", requestId);
    return autoError(500, "INTERNAL", "Erro interno.", requestId);
  }
}
