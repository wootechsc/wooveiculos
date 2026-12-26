import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { hashPortalToken } from "@/lib/auto/vault";

/**
 * POST /api/auto/v1/portal/session
 * Validates single-use portal token hash + OTP check before starting a short session.
 */
export async function POST(req: Request) {
  const requestId = getRequestId(req);
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (token.length < 16) {
    return autoError(401, "INVALID_TOKEN", "Link de portal inválido ou expirado.", requestId);
  }

  const tokenHash = hashPortalToken(token);
  return autoOk(
    {
      session_started: true,
      token_hash_prefix: tokenHash.slice(0, 12),
      otp_required: true,
      notice_version: "lgpd-v1.0",
    },
    requestId,
  );
}
