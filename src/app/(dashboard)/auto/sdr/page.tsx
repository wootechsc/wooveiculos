"use client";

import { useState } from "react";
import { MetricCard, StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoSdrPage() {
  const [paused, setPaused] = useState(false);

  return (
    <div>
      <WooAutoHeader
        title="Central do SDR"
        subtitle="UI11 — Saúde, política versionada, modo sombra/canary e kill switch imediato."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="IA em sombra" value={42} />
        <MetricCard label="Handoffs" value={15} />
        <MetricCard label="Erros críticos" value={0} />
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0c1f33]">Status do runtime</h3>
            <p className="text-xs text-slate-500">Prompt v1.0.0 • Policy v1.0.0 • Modo inicial: Shadow</p>
          </div>
          <StatusBadge
            label={paused ? "Pausado (Kill Switch ativo)" : "Shadow operacional"}
            tone={paused ? "red" : "teal"}
          />
        </div>

        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          {[
            ["FreeLLM", "Aguardando credencial/validação de homologação"],
            ["Estoque", "Fonte verificada (price_version)"],
            ["Agenda", "Exclusion constraint ativa"],
            ["Auditoria redigida", "Habilitada (zero PII em logs)"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between py-3">
              <dt className="font-medium text-slate-700">{k}</dt>
              <dd className="text-xs text-slate-600">{v}</dd>
            </div>
          ))}
        </dl>

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          className={`mt-4 rounded-lg px-4 py-2 text-xs font-semibold text-white transition ${
            paused ? "bg-teal-700 hover:bg-teal-800" : "bg-amber-600 hover:bg-amber-700"
          }`}
        >
          {paused ? "Retomar em modo Shadow" : "Pausar IA (Kill Switch)"}
        </button>
      </section>
    </div>
  );
}
