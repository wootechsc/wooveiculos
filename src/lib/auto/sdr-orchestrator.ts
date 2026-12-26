// ============================================================
// WooAuto SDR Orchestrator
// - Strict JSON proposal parser (rejects unknown fields)
// - Runs deterministic policy guard OUTSIDE the LLM
// - Supports off | shadow | canary | active kill switch modes
// - Redacts PII before logging or returning summaries
// ============================================================

import { evaluateSdrPolicy, type PolicyEvaluationResult } from "./policy-guard";
import { redactSensitiveText, simpleRedactedHash } from "./redaction";
import { SDR_PROMPT_VERSION } from "./sdr-prompt";
import { ALLOWLISTED_TOOL_NAMES } from "./sdr-tools";
import type { ConversationMode, OpportunityState, SdrMode, VehicleStatus } from "./types";

const ALLOWED_PROPOSAL_KEYS = new Set([
  "intent",
  "next_state",
  "tool",
  "args",
  "customer_reply",
  "evidence_ids",
]);

export interface SdrProposal {
  intent: string;
  next_state: OpportunityState;
  tool: string;
  args: Record<string, unknown>;
  customer_reply: string;
  evidence_ids: string[];
}

export function parseStrictSdrProposal(rawJson: string): {
  ok: boolean;
  proposal?: SdrProposal;
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "invalid_json" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "proposal_not_object" };
  }
  const obj = parsed as Record<string, unknown>;

  for (const key of Object.keys(obj)) {
    if (!ALLOWED_PROPOSAL_KEYS.has(key)) {
      return { ok: false, error: `unknown_field:${key}` };
    }
  }

  if (
    typeof obj.intent !== "string" ||
    typeof obj.next_state !== "string" ||
    typeof obj.tool !== "string" ||
    typeof obj.customer_reply !== "string" ||
    !Array.isArray(obj.evidence_ids) ||
    !obj.args ||
    typeof obj.args !== "object"
  ) {
    return { ok: false, error: "missing_or_invalid_fields" };
  }

  if (!ALLOWLISTED_TOOL_NAMES.has(obj.tool)) {
    return { ok: false, error: `tool_not_allowlisted:${obj.tool}` };
  }

  return {
    ok: true,
    proposal: {
      intent: obj.intent,
      next_state: obj.next_state as OpportunityState,
      tool: obj.tool,
      args: obj.args as Record<string, unknown>,
      customer_reply: redactSensitiveText(obj.customer_reply).text,
      evidence_ids: obj.evidence_ids.filter((x): x is string => typeof x === "string"),
    },
  };
}

export interface OrchestratorRunResult {
  executedExternally: boolean;
  mode: SdrMode;
  promptVersion: string;
  inputRedactedHash: string;
  policy: PolicyEvaluationResult;
  replyToSend: string | null;
  requiresHandoff: boolean;
}

export function evaluateOrchestratorTurn(params: {
  sdrMode: SdrMode;
  conversationMode: ConversationMode;
  customerMessage: string;
  rawProposalJson: string;
  requestedDiscountPct?: number;
  storeMaxDiscountPct?: number;
  vehicleStatus?: VehicleStatus;
  quotePriceVersion?: number;
  currentPriceVersion?: number;
  hasFinanceAuthorization?: boolean;
  hasUploadedDocumentInChat?: boolean;
  contactOptOut?: boolean;
}): OrchestratorRunResult {
  const inputRedactedHash = simpleRedactedHash(params.customerMessage);
  const parsed = parseStrictSdrProposal(params.rawProposalJson);

  if (!parsed.ok || !parsed.proposal) {
    return {
      executedExternally: false,
      mode: params.sdrMode,
      promptVersion: SDR_PROMPT_VERSION,
      inputRedactedHash,
      policy: {
        decision: "needs_human",
        policyVersion: "v1.0.0",
        reasonCode: parsed.error ?? "invalid_proposal",
        explanation: "Resposta do modelo fora do esquema estrito; encaminhado ao fallback humano.",
      },
      replyToSend: null,
      requiresHandoff: true,
    };
  }

  const policy = evaluateSdrPolicy({
    sdrMode: params.sdrMode,
    conversationMode: params.conversationMode,
    customerMessage: params.customerMessage,
    toolName: parsed.proposal.tool,
    requestedDiscountPct: params.requestedDiscountPct,
    storeMaxDiscountPct: params.storeMaxDiscountPct,
    vehicleStatus: params.vehicleStatus,
    quotePriceVersion: params.quotePriceVersion,
    currentPriceVersion: params.currentPriceVersion,
    hasFinanceAuthorization: params.hasFinanceAuthorization,
    hasUploadedDocumentInChat: params.hasUploadedDocumentInChat,
    contactOptOut: params.contactOptOut,
  });

  // Shadow mode & off mode NEVER execute external actions (AC24)
  const executedExternally =
    params.sdrMode === "active" && policy.decision === "allowed";

  return {
    executedExternally,
    mode: params.sdrMode,
    promptVersion: SDR_PROMPT_VERSION,
    inputRedactedHash,
    policy,
    replyToSend: executedExternally ? parsed.proposal.customer_reply : null,
    requiresHandoff: policy.decision === "needs_human",
  };
}
