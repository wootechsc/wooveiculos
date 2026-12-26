import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

const STAGES = [
  {
    title: "Novos",
    items: [
      { name: "Carlos", car: "Corolla XEi", aging: "12 min", origin: "WhatsApp" },
      { name: "Ana", car: "Troca Hatch 2019", aging: "28 min", origin: "Site" },
      { name: "João", car: "Polo TSI", aging: "1h", origin: "Portal" },
    ],
  },
  {
    title: "Qualificar",
    items: [
      { name: "Mariana", car: "SUV 0 km", aging: "40 min", origin: "WhatsApp" },
      { name: "Lucas", car: "Corolla XEi", aging: "2h", origin: "WhatsApp" },
    ],
  },
  {
    title: "Visita",
    items: [
      { name: "Carlos", car: "Corolla XEi", aging: "Hoje 14h30", origin: "WhatsApp" },
      { name: "Pedro", car: "Polo TSI", aging: "Amanhã 10h", origin: "Site" },
    ],
  },
  {
    title: "Prontos",
    items: [
      { name: "Carlos", car: "Corolla XEi", aging: "Handoff", origin: "WhatsApp" },
      { name: "Mariana", car: "Tracker LTZ", aging: "Handoff", origin: "WhatsApp" },
    ],
  },
];

export default function WooAutoFunilPage() {
  return (
    <div>
      <WooAutoHeader
        title="Funil Kanban"
        subtitle="UI03 — Estágios, aging, filtro loja/origem, validação e motivos de perda."
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((stage) => (
          <div key={stage.title} className="rounded-xl border border-slate-200 bg-slate-100/80 p-3">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#0c1f33]">
                {stage.title}
              </h3>
              <StatusBadge label={String(stage.items.length)} tone="slate" />
            </div>
            <div className="space-y-2.5">
              {stage.items.map((item, i) => (
                <div
                  key={`${item.name}-${i}`}
                  className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs"
                >
                  <p className="text-sm font-semibold text-[#0c1f33]">{item.name}</p>
                  <p className="text-xs text-slate-600">{item.car}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{item.origin}</span>
                    <span>{item.aging}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
