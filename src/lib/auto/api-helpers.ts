// ============================================================
// WooAuto API Helpers (/api/auto/v1)
// Standardized { code, message, request_id } envelope.
// No stack traces, no PII, no cross-tenant existence leaks.
// ============================================================

import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { AutoApiError } from "./types";

export function getRequestId(req?: Request): string {
  const incoming = req?.headers.get("x-request-id")?.trim();
  return incoming && incoming.length <= 64 ? incoming : randomUUID();
}

export function getIdempotencyKey(req: Request): string | null {
  const key = req.headers.get("idempotency-key")?.trim();
  if (!key || key.length < 8 || key.length > 128) return null;
  return key;
}

export function autoError(
  status: number,
  code: string,
  message: string,
  requestId: string,
): NextResponse<AutoApiError> {
  return NextResponse.json(
    { code, message, request_id: requestId },
    { status, headers: { "X-Request-Id": requestId } },
  );
}

export function autoOk<T>(
  data: T,
  requestId: string,
  status = 200,
): NextResponse {
  return NextResponse.json(
    { data, request_id: requestId },
    { status, headers: { "X-Request-Id": requestId } },
  );
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}
