import Link from "next/link";
import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_VEHICLES } from "@/lib/auto/mock-data";
import { formatBrlCents } from "@/lib/auto/finance-calculator";

const STATUS_META: Record<string, { label: string; tone: "teal" | "amber" | "slate" }> = {
  disponivel: { label: "Disponível", tone: "teal" },
  reservado: { label: "Reservado", tone: "amber" },
  em_transito: { label: "Em trânsito", tone: "slate" },
};

export default function WooAutoEstoquePage() {
  return (
    <div>
      <WooAutoHeader
        title="Estoque e pátio"
        subtitle="UI04 — Estoque unitário com VIN, preço versionado e mídia vinculada."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {SYNTHETIC_VEHICLES.map((v) => {
          const meta = STATUS_META[v.status] ?? { label: v.status, tone: "slate" };
          return (
            <Link
              key={v.id}
              href={`/auto/estoque/${v.id}`}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-teal-600"
            >
              <div className="flex h-36 items-center justify-center bg-slate-200 text-xs font-medium text-slate-500">
                Foto real vinculada • {v.stock_code}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#0c1f33] group-hover:text-teal-700">
                      {v.brand} {v.model}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {v.version} • {v.year_manuf}/{v.year_model}
                    </p>
                  </div>
                  <StatusBadge label={meta.label} tone={meta.tone} />
                </div>
                <p className="mt-3 text-lg font-bold text-teal-700">
                  {formatBrlCents(v.price_cents)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {v.km.toLocaleString("pt-BR")} km • Preço v{v.price_version}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
