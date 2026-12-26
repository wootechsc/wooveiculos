"use client";

import { useState } from "react";
import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_CONVERSATIONS } from "@/lib/auto/mock-data";
import { formatBrlCents } from "@/lib/auto/finance-calculator";

export default function WooAutoInboxPage() {
  const [selectedId, setSelectedId] = useState(SYNTHETIC_CONVERSATIONS[0].id);
  const [takenOver, setTakenOver] = useState<Record<string, boolean>>({});
  const active =
    SYNTHETIC_CONVERSATIONS.find((c) => c.id === selectedId) ??
    SYNTHETIC_CONVERSATIONS[0];
  const isHuman = Boolean(takenOver[active.id]) || active.aiStatus === "Humano";

  return (
    <div>
      <WooAutoHeader
        title="Inbox comercial"
        subtitle="UI02 — Contexto do estoque, mensagens da IA e takeover humano imediato."
      />

      <div className="grid gap-4 lg:grid-cols-[240px_1fr_280px]">
        <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
          {SYNTHETIC_CONVERSATIONS.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => setSelectedId(conv.id)}
              className={`mb-1 w-full rounded-lg p-3 text-left transition-colors ${
                conv.id === active.id
                  ? "bg-teal-50 text-teal-900"
                  : "hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{conv.customer}</span>
                <span className="text-[10px] font-medium text-slate-500">
                  {takenOver[conv.id] ? "Humano" : conv.aiStatus}
                </span>
              </div>
              <p className="text-xs text-slate-600">{conv.interest}</p>
            </button>
          ))}
        </div>

        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-sm font-semibold text-[#0c1f33]">
              {active.customer}
            </span>
            <StatusBadge
              label={isHuman ? "Humano assumiu (IA bloqueada)" : "IA ativa"}
              tone={isHuman ? "amber" : "teal"}
            />
          </div>
          <div className="flex-1 space-y-3">
            {active.messages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm ${
                  m.from === "ai"
                    ? "ml-auto bg-teal-50 text-teal-950"
                    : "bg-slate-100 text-slate-900"
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="text-sm font-semibold text-[#0c1f33]">Contexto IA</h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Veículo</dt>
              <dd className="font-medium text-slate-900">{active.vehicle}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Preço</dt>
              <dd className="font-medium text-slate-900">{formatBrlCents(active.priceCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Entrada declarada</dt>
              <dd className="font-medium text-slate-900">{formatBrlCents(active.downPaymentCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Visita</dt>
              <dd className="font-medium text-slate-900">{active.visitStatus}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Crédito</dt>
              <dd className="font-medium text-slate-900">{active.creditStatus}</dd>
            </div>
          </dl>
          <p className="mt-3 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-500">
            CPF, renda e anexos nunca são exibidos no card comercial nem enviados ao LLM.
          </p>
          <button
            type="button"
            onClick={() =>
              setTakenOver((prev) => ({ ...prev, [active.id]: true }))
            }
            disabled={isHuman}
            className="mt-4 w-full rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isHuman ? "Conversa assumida" : "Assumir conversa"}
          </button>
        </div>
      </div>
    </div>
  );
}
