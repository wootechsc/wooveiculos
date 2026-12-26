import { WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoPosVendaPage() {
  const rows = [
    ["Entrega", "Confirmada"],
    ["Pesquisa de satisfação", "Pendente (janela consentida)"],
    ["Garantia", "Consultar política da loja"],
    ["Retorno", "Solicitado pelo cliente"],
  ];
  return (
    <div>
      <WooAutoHeader title="Pós-venda e BI" subtitle="UI22 — Pesquisa de satisfação, garantia e relacionamento consentido (P2)." />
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
