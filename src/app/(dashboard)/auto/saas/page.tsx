import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoFiscalPage() {
  const rows = [
    ["NF-e #N-41", "Aguardando emissão"],
    ["XML / DANFE", "Acesso restrito"],
    ["SEFAZ", "Integração NotasAI/provedor pendente de homologação"],
    ["Cancelamento", "Aprovação humana obrigatória"],
  ];
  return (
    <div>
      <WooAutoHeader title="Fiscal" subtitle="UI19 — NF-e, retorno SEFAZ, XML e cancelamento controlado por humano." />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3"><StatusBadge label="Nenhuma emissão automática sem provedor credenciado" tone="amber" /></div>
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
