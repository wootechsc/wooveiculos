// ============================================================
// WooAuto Document Vault & Portal Security Primitives
// - CSPRNG portal token stored ONLY as SHA-256 hash
// - Default TTL 30 min, single-use session initiation
// - Magic-byte allowlist (PDF/JPEG/PNG), max 10MB default
// - Rejects executables & invalid files (AC09)
// - WhatsApp attachment quarantine redirect rule (AC14)
// ============================================================

import { createHash, randomBytes } from "node:crypto";
import type { DocumentScanStatus } from "./types";

export const DEFAULT_VAULT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const DEFAULT_PORTAL_TTL_MINUTES = 30;

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

export function generatePortalToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashPortalToken(token);
  return { token, tokenHash };
}

export function hashPortalToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function validatePortalLinkState(link: {
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
}, now: Date = new Date()): { valid: boolean; reason?: string } {
  if (link.revokedAt) return { valid: false, reason: "link_revoked" };
  if (link.usedAt) return { valid: false, reason: "link_already_used" };
  if (link.expiresAt.getTime() <= now.getTime()) {
    return { valid: false, reason: "link_expired" };
  }
  return { valid: true };
}

export function normalizeVaultFilename(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "documento";
  const cleaned = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 120);
  return cleaned || "documento";
}

export function detectMagicMime(bytes: Uint8Array): string | null {
  if (bytes.length < 4) return null;

  // Reject Windows PE executable (MZ) and Linux ELF
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return "application/x-executable";
  if (
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return "application/x-executable";
  }

  // PDF: %PDF
  if (
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return "application/pdf";
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }

  return null;
}

export function validateDocumentUpload(params: {
  filename: string;
  declaredMime: string;
  sizeBytes: number;
  headerBytes: Uint8Array;
  maxBytes?: number;
}): { ok: boolean; reason?: string; sanitizedFilename: string; detectedMime: string | null } {
  const maxBytes = params.maxBytes ?? DEFAULT_VAULT_MAX_BYTES;
  const sanitizedFilename = normalizeVaultFilename(params.filename);

  if (params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return {
      ok: false,
      reason: "invalid_file_size",
      sanitizedFilename,
      detectedMime: null,
    };
  }

  const detectedMime = detectMagicMime(params.headerBytes);
  if (detectedMime === "application/x-executable") {
    return {
      ok: false,
      reason: "executable_rejected",
      sanitizedFilename,
      detectedMime,
    };
  }

  if (!ALLOWED_MIME_TYPES.has(params.declaredMime) || !detectedMime || detectedMime !== params.declaredMime) {
    return {
      ok: false,
      reason: "mime_not_allowed_or_mismatch",
      sanitizedFilename,
      detectedMime,
    };
  }

  return { ok: true, sanitizedFilename, detectedMime };
}

export function computeSha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

const ALLOWED_SCAN_TRANSITIONS: Record<DocumentScanStatus, DocumentScanStatus[]> = {
  uploaded: ["quarantined", "rejected"],
  quarantined: ["scanned", "rejected", "deleted"],
  scanned: ["ocr_extracted", "needs_review", "rejected", "deleted"],
  ocr_extracted: ["needs_review", "validated", "rejected", "deleted"],
  needs_review: ["validated", "rejected", "deleted"],
  validated: ["shared", "retained", "deleted"],
  shared: ["retained", "deleted"],
  retained: ["deleted"],
  deleted: [],
  rejected: ["deleted"],
};

export function canTransitionDocumentStatus(
  from: DocumentScanStatus,
  to: DocumentScanStatus,
): boolean {
  return ALLOWED_SCAN_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Rule AC14: Any document-like attachment arriving via open WhatsApp chat
 * must be quarantined / NOT mirrored to AI context or public gallery.
 */
export function whatsappDocumentQuarantineDirective(): {
  allowInLlmContext: false;
  allowPublicGallery: false;
  customerReply: string;
} {
  return {
    allowInLlmContext: false,
    allowPublicGallery: false,
    customerReply:
      "Por segurança, não analisamos documentos enviados diretamente pelo chat aberto. Enviamos seu arquivo para quarentena e vamos orientá-lo a usar o portal seguro protegido.",
  };
}
