import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calculateFinanceEstimate,
  FinanceValidationError,
} from "../finance-calculator";
import {
  ManualFinanceAdapter,
  reconcileStatusMonotonic,
  verifyHmacSha256Signature,
} from "../finance-adapter";
import {
  generatePortalToken,
  validateDocumentUpload,
  validatePortalLinkState,
} from "../vault";

describe("Finance Calculator (AC08)", () => {
  it("calculates illustrative R$100.000, entrada R$30.000, 48x, 1.5% a.m.", () => {
    const res = calculateFinanceEstimate({
      priceCents: 10000000,
      downPaymentCents: 3000000,
      termMonths: 48,
      monthlyRateDecimal: 0.015,
    });
    expect(res.principalCents).toBe(7000000);
    // ~R$ 2.056/mês -> 205625 cents
    expect(res.monthlyInstallmentCents).toBeGreaterThan(205000);
    expect(res.monthlyInstallmentCents).toBeLessThan(206500);
    expect(res.isCet).toBe(false);
    expect(res.isOffer).toBe(false);
  });

  it("handles zero interest rate and full down payment", () => {
    const zeroRate = calculateFinanceEstimate({
      priceCents: 6000000,
      downPaymentCents: 0,
      termMonths: 12,
      monthlyRateDecimal: 0,
    });
    expect(zeroRate.monthlyInstallmentCents).toBe(500000);

    const fullDown = calculateFinanceEstimate({
      priceCents: 6000000,
      downPaymentCents: 6000000,
      termMonths: 12,
      monthlyRateDecimal: 0.015,
    });
    expect(fullDown.principalCents).toBe(0);
    expect(fullDown.monthlyInstallmentCents).toBe(0);
  });

  it("rejects invalid values with FinanceValidationError (422)", () => {
    expect(() =>
      calculateFinanceEstimate({
        priceCents: 5000000,
        downPaymentCents: 6000000,
        termMonths: 12,
        monthlyRateDecimal: 0.01,
      }),
    ).toThrow(FinanceValidationError);
  });
});

describe("ManualFinanceAdapter & Webhooks (AC10, AC11, AC12, AC25)", () => {
  it("never simulates real bank approval and requires authorization + docs", async () => {
    const adapter = new ManualFinanceAdapter();
    await expect(adapter.submit("case-1", ["doc-1"], "", "key-1")).rejects.toThrow(
      "AUTHORIZATION_REQUIRED",
    );
    await expect(adapter.submit("case-1", [], "auth-1", "key-1")).rejects.toThrow(
      "DOCUMENTS_REQUIRED",
    );

    const result = await adapter.submit("case-1", ["doc-1"], "auth-1", "key-1");
    expect(result.status).toBe("pending");
    expect(result.adapterMode).toBe("manual");
    expect(result.requiresManualOperatorTask).toBe(true);
  });

  it("verifies HMAC-SHA256 signatures and enforces monotonic events", () => {
    const raw = JSON.stringify({ event_id: "evt-1", status: "pending" });
    const secret = "test-secret";
    const sig = createHmac("sha256", secret).update(raw, "utf8").digest("hex");

    expect(verifyHmacSha256Signature(raw, `sha256=${sig}`, secret)).toBe(true);
    expect(verifyHmacSha256Signature(raw, "sha256=" + "0".repeat(64), secret)).toBe(false);

    const seen = new Set<string>(["evt-1"]);
    const dup = reconcileStatusMonotonic({
      currentSequence: 2,
      currentStatus: "pending",
      incomingSequence: 3,
      incomingStatus: "approved",
      seenEventIds: seen,
      incomingEventId: "evt-1",
    });
    expect(dup.duplicate).toBe(true);
    expect(dup.applied).toBe(false);

    const ooo = reconcileStatusMonotonic({
      currentSequence: 5,
      currentStatus: "approved",
      incomingSequence: 3,
      incomingStatus: "pending",
      seenEventIds: seen,
      incomingEventId: "evt-2",
    });
    expect(ooo.outOfOrder).toBe(true);
    expect(ooo.status).toBe("approved");
  });
});

describe("Document Vault (AC09)", () => {
  it("generates hashed CSPRNG portal tokens and rejects expired/used links", () => {
    const { token, tokenHash } = generatePortalToken();
    expect(token).not.toBe(tokenHash);
    expect(tokenHash).toHaveLength(64);

    expect(
      validatePortalLinkState({
        expiresAt: new Date(Date.now() - 1000),
        usedAt: null,
        revokedAt: null,
      }).valid,
    ).toBe(false);

    expect(
      validatePortalLinkState({
        expiresAt: new Date(Date.now() + 60_000),
        usedAt: new Date(),
        revokedAt: null,
      }).valid,
    ).toBe(false);
  });

  it("accepts valid PDF magic bytes and rejects PE executable", () => {
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    expect(
      validateDocumentUpload({
        filename: "cnh.pdf",
        declaredMime: "application/pdf",
        sizeBytes: 1024,
        headerBytes: pdfHeader,
      }).ok,
    ).toBe(true);

    const exeHeader = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);
    const exeRes = validateDocumentUpload({
      filename: "fake.pdf",
      declaredMime: "application/pdf",
      sizeBytes: 1024,
      headerBytes: exeHeader,
    });
    expect(exeRes.ok).toBe(false);
    expect(exeRes.reason).toBe("executable_rejected");
  });
});
