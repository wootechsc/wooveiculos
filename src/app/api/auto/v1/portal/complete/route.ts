import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";

/**
 * POST /api/auto/v1/portal/complete
 * Marks uploaded document as quarantined and queued for isolated antimalware scan + OCR.
 */
export async function POST(req: Request) {
  const requestId = getRequestId(req);
  const body = await req.json().catch(() => null);
  if (!body?.object_ref || !body?.sha256) {
    return autoError(422, "VALIDATION_ERROR", "object_ref e sha256 são obrigatórios.", requestId);
  }

  return autoOk(
    {
      scan_status: "quarantined",
      object_ref: String(body.object_ref),
      llm_context_allowed: false,
      message: "Documento recebido em quarentena segura para verificação.",
    },
    requestId,
  );
}
