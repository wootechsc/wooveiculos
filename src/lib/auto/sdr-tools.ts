// ============================================================
// WooAuto SDR Specialist Tool Registry (Allowlist)
// 8 specialist modules — single orchestrator per conversation.
// ============================================================

import type { SdrSpecialist } from "./types";

export interface SdrToolDefinition {
  name: string;
  specialist: SdrSpecialist;
  riskLevel: "low" | "medium" | "high";
  description: string;
  mutating: boolean;
}

export const SDR_TOOL_REGISTRY: ReadonlyArray<SdrToolDefinition> = [
  // Router
  { name: "get_context", specialist: "router", riskLevel: "low", description: "Lê contexto redigido da conversa e estado.", mutating: false },
  { name: "classify_intent", specialist: "router", riskLevel: "low", description: "Classifica intenção comercial.", mutating: false },
  { name: "propose_action", specialist: "router", riskLevel: "low", description: "Propõe próxima ação sujeita à política.", mutating: false },
  // Estoque
  { name: "search_inventory", specialist: "estoque", riskLevel: "low", description: "Busca até 3 veículos disponíveis por filtros determinísticos.", mutating: false },
  { name: "get_vehicle", specialist: "estoque", riskLevel: "low", description: "Lê ficha pública da unidade (sem custo interno).", mutating: false },
  { name: "get_vehicle_media", specialist: "estoque", riskLevel: "low", description: "Retorna mídia real vinculada ao vehicle_id.", mutating: false },
  { name: "compare", specialist: "estoque", riskLevel: "low", description: "Compara atributos públicos de veículos.", mutating: false },
  // Comercial
  { name: "quote_price", specialist: "comercial", riskLevel: "medium", description: "Calcula preço versionado em centavos.", mutating: false },
  { name: "check_discount_policy", specialist: "comercial", riskLevel: "low", description: "Valida limite de desconto por loja.", mutating: false },
  { name: "create_quote", specialist: "comercial", riskLevel: "medium", description: "Gera cotação com expiração.", mutating: true },
  // Crédito
  { name: "estimate_finance", specialist: "credito", riskLevel: "low", description: "Simulação indicativa Price sem CPF.", mutating: false },
  { name: "start_finance_case", specialist: "credito", riskLevel: "medium", description: "Cria caso financeiro em rascunho.", mutating: true },
  { name: "create_document_link", specialist: "credito", riskLevel: "high", description: "Emite link seguro de portal com TTL 30 min.", mutating: true },
  { name: "request_submit", specialist: "credito", riskLevel: "high", description: "Solicita envio após autorização explícita.", mutating: true },
  { name: "get_finance_status", specialist: "credito", riskLevel: "low", description: "Consulta status mascarado do banco.", mutating: false },
  // Agenda
  { name: "find_slots", specialist: "agenda", riskLevel: "low", description: "Consulta horários livres.", mutating: false },
  { name: "hold_slot", specialist: "agenda", riskLevel: "medium", description: "Cria hold temporário (TTL 5 min).", mutating: true },
  { name: "confirm_slot", specialist: "agenda", riskLevel: "high", description: "Confirma visita com evidência no CRM.", mutating: true },
  { name: "cancel_slot", specialist: "agenda", riskLevel: "medium", description: "Cancela e libera recurso.", mutating: true },
  // Follow-up
  { name: "schedule_followup", specialist: "followup", riskLevel: "medium", description: "Agenda lembrete dentro da janela/limite.", mutating: true },
  { name: "cancel_followup", specialist: "followup", riskLevel: "low", description: "Cancela follow-ups pendentes.", mutating: true },
  { name: "check_contact_policy", specialist: "followup", riskLevel: "low", description: "Verifica opt-out e teto 3/7d.", mutating: false },
  // Handoff
  { name: "create_handoff", specialist: "handoff", riskLevel: "high", description: "Gera resumo redigido com evidências.", mutating: true },
  { name: "assign_seller", specialist: "handoff", riskLevel: "medium", description: "Atribui vendedor por loja/rodízio.", mutating: true },
  { name: "request_human", specialist: "handoff", riskLevel: "medium", description: "Solicita atendimento humano imediato.", mutating: true },
  // Auditor
  { name: "read_redacted_trace", specialist: "auditor", riskLevel: "low", description: "Lê trilha redigida.", mutating: false },
  { name: "flag_run", specialist: "auditor", riskLevel: "low", description: "Sinaliza execução anômala.", mutating: true },
  { name: "pause_agent", specialist: "auditor", riskLevel: "high", description: "Aciona kill switch da loja/canal.", mutating: true },
];

export const ALLOWLISTED_TOOL_NAMES = new Set(
  SDR_TOOL_REGISTRY.map((t) => t.name),
);

export function getToolDefinition(name: string): SdrToolDefinition | undefined {
  return SDR_TOOL_REGISTRY.find((t) => t.name === name);
}
