import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoPortaisPage() {
  const rows = [
    { name: "Webmotors", status: "Contrato pendente", tone: "amber" as const },
    { name: "OLX", status: "Mock", tone: "slate" as const },
    { name: "Site próprio (/catalogo)", status: "Publicado", tone: "teal" as const },
    { name: "Sincronização outbox", status: "Pausa automática ao vender (AC22)", tone: "teal" as const },
  ];
  return (
    <div>
      <WooAutoHeader title="Portais e anúncios" subtitle="UI15 — Status de publicação, reconciliação e pausa automática pós-venda." />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="divide-y divide-slate-100">
          {rows.map((r) => (
            <div key={r.name} className="flex items-center justify-between py-3.5 text-sm">
              <span className="font-semibold text-[#0c1f33]">{r.name}</span>
              <StatusBadge label={r.status} tone={r.tone} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
