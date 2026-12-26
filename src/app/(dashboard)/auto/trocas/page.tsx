import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoTrocasPage() {
  const rows = [
    ["Veículo declarado", "Hatch 2019 (45.000 km)"],
    ["Referência", "Fonte licenciada (FIPE pendente de contrato) + data"],
    ["Fotos", "3 recebidas (voluntárias)"],
    ["Avaliação final", "Pendente de inspeção presencial na loja"],
  ];
  return (
    <div>
      <WooAutoHeader title="Trocas e avaliação" subtitle="UI13 — Avaliação declarada, referência licenciada e vistoria presencial." />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3"><StatusBadge label="Valor nunca garantido antes da vistoria" tone="amber" /></div>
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
