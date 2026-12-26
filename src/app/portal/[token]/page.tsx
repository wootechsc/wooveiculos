export default function CustomerDocumentPortalPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-900">
      <header className="bg-[#0c1f33] px-6 py-4 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <span className="text-sm font-bold">WooAuto | Loja Centro</span>
          <span className="text-xs text-teal-300">Atendimento seguro</span>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-6 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h1 className="text-xl font-bold text-[#0c1f33]">
            Sua solicitação de financiamento
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            UI08 — Envie apenas os documentos solicitados pela instituição selecionada. Os arquivos não são compartilhados com a IA.
          </p>
          <ol className="mt-6 space-y-3 text-sm">
            <li className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-medium">
              1. Aviso de privacidade (LGPD) e autorização
            </li>
            <li className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-medium">
              2. Dados mínimos do solicitante (OTP verificado)
            </li>
            <li className="rounded-lg border border-teal-300 bg-teal-50 px-4 py-3 font-semibold text-teal-900">
              3. Documentos solicitados (PDF, JPEG ou PNG — máx. 10 MB)
            </li>
            <li className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-medium">
              4. Conferir e encaminhar ao operador autorizado
            </li>
          </ol>
          <p className="mt-5 text-[11px] text-slate-500">
            Link de uso único com validade de 30 minutos. Nunca informe senhas, tokens bancários ou códigos de cartão.
          </p>
        </div>
      </main>
    </div>
  );
}
