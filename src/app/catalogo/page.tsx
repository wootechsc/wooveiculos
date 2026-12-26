import Link from "next/link";
import { SYNTHETIC_STORE, SYNTHETIC_VEHICLES } from "@/lib/auto/mock-data";
import { formatBrlCents } from "@/lib/auto/finance-calculator";

export default function PublicCatalogPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-900">
      <header className="bg-[#0c1f33] px-6 py-4 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="font-bold tracking-tight">
            WooAuto <span className="text-teal-400">|</span> {SYNTHETIC_STORE.name}
          </div>
          <Link
            href="/auto"
            className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
          >
            Área da loja
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-2xl font-bold text-[#0c1f33] sm:text-3xl">
          Encontre seu próximo veículo
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          UI14 — Catálogo público sincronizado com o estoque real (sem acesso administrativo). Dados sintéticos.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {SYNTHETIC_VEHICLES.filter((v) => v.status !== "vendido").map((v) => (
            <article
              key={v.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="flex h-44 items-center justify-center bg-slate-200 text-xs font-medium text-slate-500">
                Foto da unidade • {v.stock_code}
              </div>
              <div className="p-4">
                <h2 className="text-base font-bold text-[#0c1f33]">
                  {v.brand} {v.model} {v.year_model}
                </h2>
                <p className="text-xs text-slate-500">
                  {v.version} • {v.transmission} • {v.km.toLocaleString("pt-BR")} km
                </p>
                <p className="mt-3 text-xl font-bold text-teal-700">
                  {formatBrlCents(v.price_cents)}
                </p>
                <Link
                  href="/auto/inbox"
                  className="mt-4 block w-full rounded-lg bg-teal-700 px-3 py-2 text-center text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Tenho interesse
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
