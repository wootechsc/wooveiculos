import { WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoConfigPage() {
  const rows = [
    ["Política comercial", "Desconto máximo padrão 3% (acima exige gerente)"],
    ["Horários", "Seg–Sex 08h30–18h30 • Sáb 09h00–13h00"],
    ["WhatsApp", "Meta Cloud API oficial (preservada do WACRM)"],
    ["Acesso financeiro", "MFA + step-up obrigatórios"],
    ["Adapter financeiro", "ManualFinanceAdapter (sem API bancária contratada)"],
    ["Modo SDR inicial", "Shadow (100 interações revisadas antes de canary)"],
  ];

  return (
    <div>
      <WooAutoHeader
        title="Configurações"
        subtitle="UI12 — Regras comerciais, canais, limites e acesso por loja."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <dl className="divide-y divide-slate-100">
          {rows.map(([label, value]) => (
            <div key={label} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[220px_1fr]">
              <dt className="text-xs font-semibold text-[#0c1f33]">{label}</dt>
              <dd className="text-sm text-slate-600">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
