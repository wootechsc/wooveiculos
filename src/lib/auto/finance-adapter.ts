// ============================================================
// WooAuto FinanceAdapter Contract & ManualFinanceAdapter
// NEVER simulates real bank credit approval (AC12, AC25).
// Verifies HMAC webhook signatures on rawBody (AC11).
// Enforces monotonic status updates by sequence/timestamp.
// ============================================================

import { createHmac, timingSafeEqual } from "node:crypto";
import type { FinanceFlag } from "./types";

export interface FinanceCapabilities {
  simulation: boolean;
  proposal: boolean;
  documents: boolean;
  webhook: boolean;
  statusQuery: boolean;
}

export interface FinanceQuoteResult {
  externalRef: string;
  status: FinanceFlag;
  terms: Record<string, unknown> | null;
  expiresAt: string | null;
  adapterMode: "manual" | "sandbox" | "production";
}

export interface FinanceSubmitResult {
  externalRef: string;
  submittedAt: string;
  status: FinanceFlag;
  adapterMode: "manual" | "sandbox" | "production";
  requiresManualOperatorTask: boolean;
  operatorMessage: string;
}

export interface FinanceStatusResult {
  externalRef: string;
  normalizedStatus: FinanceFlag;
  statusSequence: number;
  reasonCode: string | null;
  providerTime: string;
}

export interface FinanceAdapter {
  readonly providerName: string;
  readonly mode: "manual" | "sandbox" | "production";
  capabilities(): FinanceCapabilities;
  quote(inputMinimized: Record<string, unknown>, idempotencyKey: string): Promise<FinanceQuoteResult>;
  submit(
    caseRef: string,
    scopedDocumentRefs: string[],
    authorizationRef: string,
    idempotencyKey: string,
  ): Promise<FinanceSubmitResult>;
  status(externalRef: string): Promise<FinanceStatusResult>;
  verifyWebhook(rawBody: string, signatureHeader: string | null, secret: string): boolean;
}

/**
 * Safe internal fallback adapter when no bank API is contracted/homologated.
 * Strictly forbids fabricating credit approvals.
 */
export class ManualFinanceAdapter implements FinanceAdapter {
  readonly providerName = "manual";
  readonly mode = "manual" as const;

  capabilities(): FinanceCapabilities {
    return {
      simulation: false,
      proposal: false,
      documents: false,
      webhook: false,
      statusQuery: false,
    };
  }

  async quote(
    _inputMinimized: Record<string, unknown>,
    idempotencyKey: string,
  ): Promise<FinanceQuoteResult> {
    return {
      externalRef: `manual-quote-${idempotencyKey.slice(0, 12)}`,
      status: "pending",
      terms: null,
      expiresAt: null,
      adapterMode: "manual",
    };
  }

  async submit(
    caseRef: string,
    scopedDocumentRefs: string[],
    authorizationRef: string,
    idempotencyKey: string,
  ): Promise<FinanceSubmitResult> {
    if (!authorizationRef || authorizationRef.trim().length === 0) {
      throw new Error("AUTHORIZATION_REQUIRED");
    }
    if (scopedDocumentRefs.length === 0) {
      throw new Error("DOCUMENTS_REQUIRED");
    }

    return {
      externalRef: `manual-${caseRef.slice(0, 8)}-${idempotencyKey.slice(0, 8)}`,
      submittedAt: new Date().toISOString(),
      status: "pending", // NEVER returns "approved"!
      adapterMode: "manual",
      requiresManualOperatorTask: true,
      operatorMessage:
        "Integração financeira automática não habilitada. Tarefa gerada para operador autorizado protocolar no portal oficial e registrar evidência.",
    };
  }

  async status(externalRef: string): Promise<FinanceStatusResult> {
    return {
      externalRef,
      normalizedStatus: "pending",
      statusSequence: 0,
      reasonCode: "manual_verification_pending",
      providerTime: new Date().toISOString(),
    };
  }

  verifyWebhook(
    rawBody: string,
    signatureHeader: string | null,
    secret: string,
  ): boolean {
    return verifyHmacSha256Signature(rawBody, signatureHeader, secret);
  }
}

/**
 * Constant-time HMAC-SHA256 verification on exact rawBody (AC11).
 */
export function verifyHmacSha256Signature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;
  const normalized = signatureHeader.replace(/^sha256=/i, "").trim();
  if (!normalized || normalized.length !== 64) return false;

  const expected = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  try {
    return timingSafeEqual(
      Buffer.from(expected, "hex"),
      Buffer.from(normalized, "hex"),
    );
  } catch {
    return false;
  }
}

/**
 * Monotonic status reconciliation (AC11).
 * Out-of-order events are flagged for manual review and do NOT regress status.
 */
export function reconcileStatusMonotonic(params: {
  currentSequence: number;
  currentStatus: FinanceFlag;
  incomingSequence: number;
  incomingStatus: FinanceFlag;
  seenEventIds: Set<string>;
  incomingEventId: string;
}): {
  applied: boolean;
  duplicate: boolean;
  outOfOrder: boolean;
  status: FinanceFlag;
  sequence: number;
} {
  if (params.seenEventIds.has(params.incomingEventId)) {
    return {
      applied: false,
      duplicate: true,
      outOfOrder: false,
      status: params.currentStatus,
      sequence: params.currentSequence,
    };
  }

  if (params.incomingSequence <= params.currentSequence) {
    return {
      applied: false,
      duplicate: false,
      outOfOrder: true,
      status: params.currentStatus,
      sequence: params.currentSequence,
    };
  }

  return {
    applied: true,
    duplicate: false,
    outOfOrder: false,
    status: params.incomingStatus,
    sequence: params.incomingSequence,
  };
}
