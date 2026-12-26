import { MetricCard, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_METRICS } from "@/lib/auto/mock-data";
import Link from "next/link";

const FUNNEL_BARS = [
  { label: "Recebidos", value: SYNTHETIC_METRICS.newLeads, pct: 100 },
  { label: "Qualificados", value: SYNTHETIC_METRICS.qualified, pct: 75 },
  { label: "Visitas", value: SYNTHETIC_METRICS.visits, pct: 25 },
  { label: "Fechados", value: SYNTHETIC_METRICS.sales, pct: 10 },
];

export default function WooAutoDashboardPage() {
  return (
    <div>
      <WooAutoHeader
        title="Dashboard WooAuto"
        subtitle="UI01 — Visão de operação, métricas por loja e funil comercial."
        actions={
          <Link
            href="/catalogo"
            className="rounded-lg bg-[#0c1f33] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#16324f]"
          >
            Abrir catálogo público
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Novos leads" value={SYNTHETIC_METRICS.newLeads} hint="Janela 30 dias" />
        <MetricCard label="Visitas" value={SYNTHETIC_METRICS.visits} hint={`Show rate ${SYNTHETIC_METRICS.showRatePct}%`} />
        <MetricCard label="Vendas" value={SYNTHETIC_METRICS.sales} hint="Conversão 9,5%" />
        <MetricCard label="Tempo 1ª resposta" value={`${SYNTHETIC_METRICS.avgFirstResponseSec}s`} hint="Meta P95 < 5s" />
      </div>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-[#0c1f33]">Funil de oportunidades</h3>
        <div className="mt-4 space-y-4">
          {FUNNEL_BARS.map((bar) => (
            <div key={bar.label} className="grid grid-cols-[120px_1fr_48px] items-center gap-3">
              <span className="text-xs font-medium text-slate-700">{bar.label}</span>
              <div className="h-3.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-600 transition-all"
                  style={{ width: `${bar.pct}%` }}
                />
              </div>
              <span className="text-right text-xs font-semibold text-[#0c1f33]">{bar.value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
