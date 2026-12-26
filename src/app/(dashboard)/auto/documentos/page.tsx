import { StatusBadge, WooAutoHeader } from "@/components/auto/auto-ui";
import { SYNTHETIC_DOCUMENTS } from "@/lib/auto/mock-data";

export default function WooAutoDocumentosPage() {
  return (
    <div>
      <WooAutoHeader
        title="Central de documentos"
        subtitle="UI09 — Cofre privado em quarentena, scan/OCR isolado (sem LLM), revisão humana e sem download em massa."
      />
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="divide-y divide-slate-100">
          {SYNTHETIC_DOCUMENTS.map((doc) => (
            <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5 text-sm">
              <div>
                <p className="font-semibold text-[#0c1f33]">{doc.label}</p>
                <p className="text-xs text-slate-500">Origem: {doc.channel}</p>
              </div>
              <StatusBadge
                label={doc.status}
                tone={doc.status === "Scan concluído" ? "teal" : "amber"}
              />
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          Acesso restrito ao operador financeiro designado com autenticação step-up e log de auditoria obrigatório.
        </p>
      </div>
    </div>
  );
}
