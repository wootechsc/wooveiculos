import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoPropostasPage() {
  const rows = [
    ["Cotação #Q-201", "Válida até 18h (price_version v3)"],
    ["Reserva", "Validada (1 reserva ativa por unidade)"],
    ["Venda", "Aguardando aprovação/fechamento humano"],
    ["Entrega", "Não agendada"],
  ];
  return (
    <div>
      <WooAutoHeader title="Propostas e venda" subtitle="UI16 — Cotação versionada, reserva comercial, venda atômica e entrega." />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3"><StatusBadge label="Reserva comercial não equivale a venda" tone="slate" /></div>
        <dl className="divide-y divide-slate-100">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[200px_1fr]">
              <dt className="text-xs font-medium text-slate-500">{k}</dt>
              <dd className="text-sm font-medium text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
