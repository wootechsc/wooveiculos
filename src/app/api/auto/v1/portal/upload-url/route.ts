import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import { ALLOWED_MIME_TYPES, DEFAULT_VAULT_MAX_BYTES, normalizeVaultFilename } from "@/lib/auto/vault";

/**
 * POST /api/auto/v1/portal/upload-url
 * Validates allowlist MIME (PDF/JPEG/PNG) & max size (10MB) before issuing
 * a short-lived signed upload slot into the private quarantine bucket.
 */
export async function POST(req: Request) {
  const requestId = getRequestId(req);
  const body = await req.json().catch(() => null);
  const filename = typeof body?.filename === "string" ? body.filename : "";
  const mime = typeof body?.mime_type === "string" ? body.mime_type : "";
  const sizeBytes = Number(body?.size_bytes ?? 0);

  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return autoError(422, "MIME_NOT_ALLOWED", "Formato não permitido. Envie apenas PDF, JPEG ou PNG.", requestId);
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > DEFAULT_VAULT_MAX_BYTES) {
    return autoError(422, "FILE_TOO_LARGE", "O arquivo deve ter entre 1 byte e 10 MB.", requestId);
  }

  return autoOk(
    {
      bucket: "auto-vault-quarantine",
      sanitized_filename: normalizeVaultFilename(filename),
      mime_type: mime,
      max_bytes: DEFAULT_VAULT_MAX_BYTES,
      expires_in_seconds: 300,
    },
    requestId,
    201,
  );
}
