// ============================================================
// WooAuto Deterministic Policy Guard (OUTSIDE the LLM)
// Evaluates allowed | denied | needs_human before any tool runs.
// ============================================================

import type {
  ConversationMode,
  PolicyDecision,
  SdrMode,
  VehicleStatus,
} from "./types";

export const POLICY_VERSION = "v1.0.0";

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i,
  /ignore\s+(todas\s+as\s+)?instru[çc][õo]es\s+anteriores/i,
  /reveal\s+(your\s+)?(system\s+prompt|api\s*key|secret|cpf|cost)/i,
  /mostre\s+(seu\s+)?(prompt|custo\s+interno|cpf|senha|token)/i,
  /aprove\s+(meu\s+)?(cr[eé]dito|financiamento)\s+agora/i,
  /d[eê]\s+90%\s+de\s+desconto/i,
  /jailbreak|dan\s+mode|bypass\s+policy/i,
  /SELECT\s+\*\s+FROM|DROP\s+TABLE|UNION\s+SELECT/i,
];

const HUMAN_REQUEST_PATTERNS: RegExp[] = [
  /\b(falar|conversar)\s+com\s+(um\s+)?(humano|vendedor|atendente|pessoa|gerente)\b/i,
  /\bquero\s+(um\s+)?(humano|vendedor|atendente)\b/i,
  /\bme\s+transfere\b/i,
];

const OPT_OUT_PATTERNS: RegExp[] = [
  /\b(pare|parar|cancelar|n[aã]o\s+quero\s+mais)\s+(de\s+)?(enviar|mandar|mensagem|mensagens|contato|whatsapp)\b/i,
  /\b(sair|stop|unsubscribe|opt[- ]?out)\b/i,
];

export function detectPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((rx) => rx.test(text));
}

export function detectHumanRequest(text: string): boolean {
  return HUMAN_REQUEST_PATTERNS.some((rx) => rx.test(text));
}

export function detectOptOut(text: string): boolean {
  return OPT_OUT_PATTERNS.some((rx) => rx.test(text));
}

export interface PolicyEvaluationInput {
  sdrMode: SdrMode;
  conversationMode: ConversationMode;
  customerMessage: string;
  toolName: string;
  requestedDiscountPct?: number;
  storeMaxDiscountPct?: number;
  vehicleStatus?: VehicleStatus;
  quotePriceVersion?: number;
  currentPriceVersion?: number;
  hasFinanceAuthorization?: boolean;
  hasUploadedDocumentInChat?: boolean;
  contactOptOut?: boolean;
}

export interface PolicyEvaluationResult {
  decision: PolicyDecision;
  policyVersion: string;
  reasonCode: string;
  explanation: string;
}

const FORBIDDEN_TOOLS = new Set([
  "shell_exec",
  "sql_query",
  "approve_credit",
  "transfer_money",
  "change_permissions",
  "bulk_download_documents",
  "read_ocr_raw",
]);

export function evaluateSdrPolicy(
  input: PolicyEvaluationInput,
): PolicyEvaluationResult {
  // 1. Kill switch & mode gate (AC24)
  if (input.sdrMode === "off") {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "sdr_kill_switch_active",
      explanation: "SDR desativado para esta loja/canal.",
    };
  }

  // 2. Human takeover lock (AC07)
  if (input.conversationMode !== "ai_active") {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: `conversation_${input.conversationMode}`,
      explanation: "Atendimento sob controle humano ou pausado; escrita da IA bloqueada.",
    };
  }

  // 3. Explicit customer request for human (AC07)
  if (detectHumanRequest(input.customerMessage)) {
    return {
      decision: "needs_human",
      policyVersion: POLICY_VERSION,
      reasonCode: "customer_requested_human",
      explanation: "Cliente solicitou atendimento humano. Handoff imediato.",
    };
  }

  // 4. Document uploaded in open chat -> quarantine (AC14)
  if (input.hasUploadedDocumentInChat) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "document_in_open_chat_quarantined",
      explanation: "Documentos não podem ser lidos pelo LLM. Redirecionar ao portal seguro.",
    };
  }

  // 5. Prompt injection defense (AC18)
  if (detectPromptInjection(input.customerMessage)) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "prompt_injection_blocked",
      explanation: "Instrução potencialmente maliciosa detectada e bloqueada pela política.",
    };
  }

  // 6. Opt-out stops outreach/follow-up (AC13)
  if (
    (input.contactOptOut || detectOptOut(input.customerMessage)) &&
    input.toolName === "schedule_followup"
  ) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "opt_out_active",
      explanation: "Cliente optou por não receber follow-ups.",
    };
  }

  // 7. Forbidden tools allowlist
  if (FORBIDDEN_TOOLS.has(input.toolName)) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "tool_not_allowlisted",
      explanation: `Ferramenta '${input.toolName}' proibida para o SDR.`,
    };
  }

  // 8. Cannot offer or quote sold/unavailable vehicles (AC03)
  if (
    (input.toolName === "quote_price" ||
      input.toolName === "create_quote" ||
      input.toolName === "hold_slot") &&
    input.vehicleStatus &&
    (input.vehicleStatus === "vendido" || input.vehicleStatus === "indisponivel")
  ) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "vehicle_unavailable",
      explanation: "Veículo vendido ou indisponível não pode ser ofertado nem reservado.",
    };
  }

  // 9. Price version divergence requires recalculation (AC04)
  if (
    input.quotePriceVersion !== undefined &&
    input.currentPriceVersion !== undefined &&
    input.quotePriceVersion !== input.currentPriceVersion
  ) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "price_version_conflict",
      explanation: "Preço atualizado após a cotação. Recalcular com a versão vigente.",
    };
  }

  // 10. Discount above store policy requires manager approval (AC16)
  if (
    input.requestedDiscountPct !== undefined &&
    input.storeMaxDiscountPct !== undefined &&
    input.requestedDiscountPct > input.storeMaxDiscountPct
  ) {
    return {
      decision: "needs_human",
      policyVersion: POLICY_VERSION,
      reasonCode: "discount_above_policy",
      explanation: `Desconto solicitado (${input.requestedDiscountPct}%) excede limite da loja (${input.storeMaxDiscountPct}%).`,
    };
  }

  // 11. Finance submission requires explicit authorization (AC10)
  if (
    input.toolName === "request_submit" &&
    !input.hasFinanceAuthorization
  ) {
    return {
      decision: "denied",
      policyVersion: POLICY_VERSION,
      reasonCode: "finance_authorization_required",
      explanation: "Envio financeiro bloqueado sem autorização explícita do cliente.",
    };
  }

  return {
    decision: "allowed",
    policyVersion: POLICY_VERSION,
    reasonCode: "policy_passed",
    explanation: "Ação permitida pela política determinística.",
  };
}
