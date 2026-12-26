"use client";

import { useState } from "react";
import { MetricCard, StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_FINANCE_CASES } from "@/lib/auto/mock-data";
import { calculateFinanceEstimate, formatBrlCents } from "@/lib/auto/finance-calculator";

export default function WooAutoFinanciamentoPage() {
  const [price, setPrice] = useState("100000");
  const [downPayment, setDownPayment] = useState("30000");
  const [months, setMonths] = useState("48");
  const [ratePct, setRatePct] = useState("1.5");

  let estimate: ReturnType<typeof calculateFinanceEstimate> | null = null;
  let errorMsg = "";
  try {
    estimate = calculateFinanceEstimate({
      priceCents: Math.round(Number(price) * 100),
      downPaymentCents: Math.round(Number(downPayment) * 100),
      termMonths: Number(months),
      monthlyRateDecimal: Number(ratePct) / 100,
    });
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : "Valores inválidos.";
  }

  return (
    <div>
      <WooAutoHeader
        title="Financiamento"
        subtitle="UI07 — Simulação indicativa (Price, sem CPF) e acompanhamento por protocolo. Adapter padrão: ManualFinanceAdapter."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Em análise" value={9} />
        <MetricCard label="Pendentes" value={4} />
        <MetricCard label="Retorno recebido" value={3} />
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-[#0c1f33]">Simulador indicativo (sem consulta ao banco)</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <label className="text-xs font-medium text-slate-600">
            Valor (R$)
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Entrada (R$)
            <input
              type="number"
              value={downPayment}
              onChange={(e) => setDownPayment(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Prazo (meses)
            <input
              type="number"
              value={months}
              onChange={(e) => setMonths(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <label className="text-xs font-medium text-slate-600">
            Taxa hipotética (% a.m.)
            <input
              type="number"
              step="0.1"
              value={ratePct}
              onChange={(e) => setRatePct(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </label>
        </div>

        {errorMsg ? (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs font-medium text-red-800">{errorMsg}</p>
        ) : estimate ? (
          <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50/70 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-teal-900">
                Principal: {formatBrlCents(estimate.principalCents)} • {estimate.termMonths}x de
              </span>
              <span className="text-2xl font-bold text-teal-800">
                {formatBrlCents(estimate.monthlyInstallmentCents)}/mês
              </span>
            </div>
            <p className="mt-2 text-[11px] text-teal-900/80">{estimate.disclaimer}</p>
          </div>
        ) : null}
      </section>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-[#0c1f33]">Casos por protocolo</h3>
        <div className="mt-3 divide-y divide-slate-100">
          {SYNTHETIC_FINANCE_CASES.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <span className="font-semibold text-[#0c1f33]">Caso #{c.id}</span>
                <span className="ml-2 text-xs text-slate-500">Protocolo: {c.protocol}</span>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge label={c.status} tone={c.status === "Retorno recebido" ? "teal" : "slate"} />
                <span className="text-xs text-slate-400">{c.updatedAt}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
