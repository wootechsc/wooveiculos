import { WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoComprasPage() {
  const rows = [
    ["Compra #A-31", "Recebida"],
    ["Consignação #A-32", "Contrato pendente"],
    ["Preparação #A-33", "Em vistoria"],
    ["Custo de aquisição", "Restrito ao gerente/admin"],
  ];
  return (
    <div>
      <WooAutoHeader title="Compras e preparação" subtitle="UI17 — Aquisição, consignação, inspeção e custo interno restrito." />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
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
