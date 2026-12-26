import { autoError, autoOk, getIdempotencyKey, getRequestId } from "@/lib/auto/api-helpers";
import { verifyHmacSha256Signature } from "@/lib/auto/finance-adapter";
import { redactSensitiveText } from "@/lib/auto/redaction";

/**
 * POST /api/auto/v1/webhooks/finance/:provider
 * Reads exact rawBody, verifies HMAC-SHA256 signature, never leaks PII (AC11).
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const requestId = getRequestId(req);
  const { provider } = await context.params;
  const secret = process.env.WOOAUTO_FINANCE_WEBHOOK_SECRET ?? "";
  const rawBody = await req.text();
  const signature = req.headers.get("x-wooauto-signature") ?? req.headers.get("x-hub-signature-256");

  if (!verifyHmacSha256Signature(rawBody, signature, secret)) {
    return autoError(401, "INVALID_SIGNATURE", "Assinatura HMAC inválida.", requestId);
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return autoError(422, "INVALID_JSON", "Corpo JSON inválido.", requestId);
  }

  const eventId = String(payload.event_id ?? getIdempotencyKey(req) ?? "");
  if (!eventId) {
    return autoError(422, "MISSING_EVENT_ID", "event_id é obrigatório para deduplicação.", requestId);
  }

  // Persist sanitized event via worker/outbox in live environment (no PII logged)
  const safeReason = redactSensitiveText(String(payload.reason_code ?? "")).text;

  return autoOk(
    {
      accepted: true,
      provider,
      event_id: eventId,
      reason_code: safeReason || null,
    },
    requestId,
    200,
  );
}
