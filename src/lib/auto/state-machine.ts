// ============================================================
// WooAuto Opportunity, Visit & Finance State Machine
// Separates conversational mode, opportunity stage & credit status.
// Credit status NEVER blocks scheduling a visit (AC17).
// ============================================================

import type {
  ConversationMode,
  FinanceFlag,
  OpportunityState,
  VisitFlag,
} from "./types";

const ALLOWED_OPPORTUNITY_TRANSITIONS: Record<
  OpportunityState,
  OpportunityState[]
> = {
  NEW: ["CONTACTED", "QUALIFYING", "HUMAN_ACTIVE", "LOST"],
  CONTACTED: ["QUALIFYING", "NURTURE", "READY_HANDOFF", "HUMAN_ACTIVE", "LOST"],
  QUALIFYING: [
    "VEHICLE_SELECTED",
    "NURTURE",
    "READY_HANDOFF",
    "HUMAN_ACTIVE",
    "LOST",
  ],
  VEHICLE_SELECTED: [
    "NEGOTIATING",
    "QUALIFYING",
    "READY_HANDOFF",
    "HUMAN_ACTIVE",
    "NURTURE",
    "LOST",
  ],
  NEGOTIATING: [
    "READY_HANDOFF",
    "VEHICLE_SELECTED",
    "HUMAN_ACTIVE",
    "WON",
    "LOST",
    "NURTURE",
  ],
  READY_HANDOFF: ["HUMAN_ACTIVE", "WON", "LOST"],
  HUMAN_ACTIVE: ["WON", "LOST", "QUALIFYING", "NURTURE"],
  NURTURE: ["QUALIFYING", "HUMAN_ACTIVE", "LOST"],
  WON: [],
  LOST: ["QUALIFYING"],
};

export function canTransitionOpportunity(
  from: OpportunityState,
  to: OpportunityState,
): boolean {
  if (from === to) return true;
  return ALLOWED_OPPORTUNITY_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface LeadStateSnapshot {
  opportunityState: OpportunityState;
  conversationMode: ConversationMode;
  visitFlag: VisitFlag;
  financeFlag: FinanceFlag;
  contactOptOut: boolean;
  followupsLast7Days: number;
  maxFollowups7d: number;
}

/**
 * Scheduling a visit is ALWAYS independent of credit status (AC17).
 */
export function canScheduleVisit(state: LeadStateSnapshot): boolean {
  return state.opportunityState !== "LOST" && state.opportunityState !== "WON";
}

/**
 * Outreach / follow-up policy (AC13).
 * Immediate stop on opt-out, won, lost, human takeover, or cap reached.
 */
export function canSendFollowup(state: LeadStateSnapshot): {
  allowed: boolean;
  reason: string;
} {
  if (state.contactOptOut) {
    return { allowed: false, reason: "opt_out_active" };
  }
  if (state.conversationMode === "human" || state.conversationMode === "paused" || state.conversationMode === "closed") {
    return { allowed: false, reason: `conversation_${state.conversationMode}` };
  }
  if (state.opportunityState === "WON" || state.opportunityState === "LOST") {
    return { allowed: false, reason: `opportunity_${state.opportunityState.toLowerCase()}` };
  }
  if (state.followupsLast7Days >= state.maxFollowups7d) {
    return { allowed: false, reason: "followup_cap_reached" };
  }
  return { allowed: true, reason: "within_policy" };
}

/**
 * Handoff trigger rules (section 5.8).
 */
export function shouldTriggerHandoff(params: {
  visitFlag: VisitFlag;
  requestedHuman: boolean;
  requestedClosingOrNegotiation: boolean;
  financeSubmittedWithExplicitInterest: boolean;
  discountExceedsPolicy: boolean;
  riskOrExceptionFlag: boolean;
}): { trigger: boolean; reason: string | null } {
  if (params.requestedHuman) {
    return { trigger: true, reason: "customer_requested_human" };
  }
  if (params.riskOrExceptionFlag) {
    return { trigger: true, reason: "risk_or_exception" };
  }
  if (params.discountExceedsPolicy) {
    return { trigger: true, reason: "discount_above_policy" };
  }
  if (params.visitFlag === "confirmed") {
    return { trigger: true, reason: "visit_confirmed" };
  }
  if (params.requestedClosingOrNegotiation) {
    return { trigger: true, reason: "closing_or_negotiation_requested" };
  }
  if (params.financeSubmittedWithExplicitInterest) {
    return { trigger: true, reason: "finance_case_submitted" };
  }
  return { trigger: false, reason: null };
}
