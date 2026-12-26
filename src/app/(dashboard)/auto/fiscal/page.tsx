import { MetricCard, WooAutoHeader } from "@/components/auto/auto-ui";

export default function WooAutoFinanceiroPage() {
  return (
    <div>
      <WooAutoHeader title="Financeiro" subtitle="UI18 — Caixa, despesas por veículo, comissões e lançamentos imutáveis (P1)." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Contas a receber" value="R$ 128.000" />
        <MetricCard label="Contas a pagar" value="R$ 42.000" />
        <MetricCard label="Preparação" value="R$ 6.500" />
        <MetricCard label="Comissões" value="Em conferência" />
      </div>
    </div>
  );
}
