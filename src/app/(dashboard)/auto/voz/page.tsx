import { WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoSaasPage() {
  const rows = [
    ["Grupo exemplo", "2 lojas configuradas"],
    ["Plano", "Piloto"],
    ["Permissões", "RBAC por loja (10 perfis)"],
    ["Saúde da plataforma", "Sem incidentes"],
    ["Acesso documental", "Bloqueado para Mega Admin por padrão"],
  ];
  return (
    <div>
      <WooAutoHeader title="Administração SaaS" subtitle="UI20 — Planos, usuários, grupos, escopos e saúde multiempresa." />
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
