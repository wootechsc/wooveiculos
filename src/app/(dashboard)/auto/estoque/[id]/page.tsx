import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_VEHICLES } from "@/lib/auto/mock-data";
import { formatBrlCents } from "@/lib/auto/finance-calculator";

export default async function WooAutoVehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const v = SYNTHETIC_VEHICLES.find((item) => item.id === id) ?? SYNTHETIC_VEHICLES[0];
  if (!v) notFound();

  const rows = [
    ["Código / VIN", `${v.stock_code} / Final ${v.vin?.slice(-4) ?? "—"}`],
    ["Placa", v.plate ?? "0 km (sem placa)"],
    ["Quilometragem", `${v.km.toLocaleString("pt-BR")} km`],
    ["Preço e versão", `${formatBrlCents(v.price_cents)} / v${v.price_version}`],
    ["Combustível / Câmbio", `${v.fuel} / ${v.transmission}`],
    ["Vistoria", v.inspection_status],
    ["Garantia", v.warranty_notes ?? "Consultar loja"],
    ["Histórico declarado", v.declared_history ?? "—"],
    ["Custo interno", "Restrito ao gerente/admin"],
  ];

  return (
    <div>
      <WooAutoHeader
        title={`Ficha — ${v.brand} ${v.model}`}
        subtitle="UI05 — Dados verificados da unidade, versão do preço e condição."
        actions={
          <Link
            href="/auto/estoque"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Voltar ao estoque
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0c1f33]">{v.version}</h3>
          <StatusBadge label={v.status} tone={v.status === "disponivel" ? "teal" : "amber"} />
        </div>
        <dl className="divide-y divide-slate-100">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[200px_1fr]">
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className="text-sm font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
