"use client";

import { useState } from "react";
import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_HANDOFFS } from "@/lib/auto/mock-data";
import { formatBrlCents } from "@/lib/auto/finance-calculator";

export default function WooAutoHandoffsPage() {
  const [decisions, setDecisions] = useState<Record<string, "accepted" | "rejected">>({});

  return (
    <div>
      <WooAutoHeader
        title="Oportunidade pronta"
        subtitle="UI10 — Entrega ao vendedor com evidências message_id e próxima ação (sem CPF, renda ou anexos)."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {SYNTHETIC_HANDOFFS.map((ho) => {
          const decision = decisions[ho.id];
          return (
            <div key={ho.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0c1f33]">
                    {ho.customer} | {ho.vehicle}
                  </h3>
                  <p className="text-xs font-medium text-teal-700">{ho.visitSummary}</p>
                </div>
                <StatusBadge
                  label={
                    decision === "accepted"
                      ? "Aceito"
                      : decision === "rejected"
                        ? "Rejeitado"
                        : "Pendente"
                  }
                  tone={decision === "accepted" ? "teal" : decision === "rejected" ? "red" : "amber"}
                />
              </div>

              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Preço</dt>
                  <dd className="font-semibold text-slate-900">{formatBrlCents(ho.priceCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Entrada declarada</dt>
                  <dd className="font-semibold text-slate-900">{formatBrlCents(ho.declaredDownPaymentCents)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Crédito</dt>
                  <dd className="font-semibold text-slate-900">{ho.creditStatus}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Próxima ação</dt>
                  <dd className="font-semibold text-slate-900">{ho.nextAction}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Evidências</dt>
                  <dd className="font-mono text-[11px] text-slate-600">{ho.evidenceMessageIds.join(", ")}</dd>
                </div>
              </dl>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setDecisions((p) => ({ ...p, [ho.id]: "accepted" }))}
                  className="flex-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Aceitar lead
                </button>
                <button
                  type="button"
                  onClick={() => setDecisions((p) => ({ ...p, [ho.id]: "rejected" }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Rejeitar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
