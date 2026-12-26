"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  Bot,
  Calendar,
  Car,
  CheckCircle2,
  CreditCard,
  FileLock2,
  FileText,
  Globe,
  Kanban,
  LayoutDashboard,
  MessageSquare,
  Phone,
  Receipt,
  Repeat,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Wallet,
} from "lucide-react";

export const WOOAUTO_NAV = [
  { href: "/auto", label: "Dashboard", icon: LayoutDashboard },
  { href: "/auto/inbox", label: "Atendimento", icon: MessageSquare },
  { href: "/auto/funil", label: "Funil", icon: Kanban },
  { href: "/auto/estoque", label: "Estoque", icon: Car },
  { href: "/auto/agenda", label: "Agenda", icon: Calendar },
  { href: "/auto/financiamento", label: "Financiamento", icon: CreditCard },
  { href: "/auto/documentos", label: "Documentos", icon: FileLock2 },
  { href: "/auto/handoffs", label: "Oportunidades", icon: CheckCircle2 },
  { href: "/auto/sdr", label: "Agentes IA", icon: Bot },
  { href: "/auto/trocas", label: "Trocas", icon: Repeat },
  { href: "/auto/portais", label: "Portais", icon: Globe },
  { href: "/auto/propostas", label: "Propostas", icon: FileText },
  { href: "/auto/compras", label: "Compras", icon: ShoppingBag },
  { href: "/auto/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/auto/fiscal", label: "Fiscal", icon: Receipt },
  { href: "/auto/saas", label: "Admin SaaS", icon: ShieldCheck },
  { href: "/auto/voz", label: "Voz", icon: Phone },
  { href: "/auto/pos-venda", label: "Pós-venda", icon: BarChart3 },
  { href: "/auto/configuracoes", label: "Configurações", icon: Settings },
];

export function WooAutoHeader({
  title,
  subtitle,
  storeName = "Loja Centro",
  actions,
}: {
  title: string;
  subtitle?: string;
  storeName?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-bold tracking-tight text-[#0c1f33] sm:text-2xl">
            {title}
          </h2>
          <span className="inline-flex items-center rounded-full border border-teal-700/20 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
            {storeName}
          </span>
        </div>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
          Dados sintéticos • Nenhuma integração bancária ativa
        </span>
        {actions}
      </div>
    </div>
  );
}

export function WooAutoSubNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navegação WooAuto"
      className="mb-6 flex gap-1.5 overflow-x-auto rounded-xl bg-[#0c1f33] p-2 text-slate-100"
    >
      {WOOAUTO_NAV.map((item) => {
        const isActive =
          item.href === "/auto"
            ? pathname === "/auto"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400",
              isActive
                ? "bg-teal-600 text-white"
                : "text-slate-300 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function WooAutoShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full rounded-2xl bg-[#f4f7fa] p-4 text-slate-900 sm:p-6">
      <WooAutoSubNav />
      {children}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-bold text-[#0c1f33]">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "teal" | "amber" | "red" | "slate" | "neutral";
}) {
  const styles: Record<string, string> = {
    teal: "bg-teal-50 text-teal-800 border-teal-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    red: "bg-red-50 text-red-800 border-red-200",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    neutral: "bg-slate-50 text-slate-700 border-slate-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles[tone],
      )}
    >
      {label}
    </span>
  );
}
