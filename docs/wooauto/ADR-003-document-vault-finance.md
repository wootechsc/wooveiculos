# ADR-003: Cofre Documental Isolado e Contrato FinanceAdapter

- **Status:** Aceito (Gate G0)
- **Data:** 2026-12-26

## Contexto
Propostas de financiamento exigem coleta de documentos pessoais e envio seguro a instituições financeiras credenciadas. Nenhuma API bancária real foi contratada ou homologada ainda.

## Decisão
1. **Cofre documental segregado**: bucket privado `auto-vault-quarantine` (`public = false`). Links de portal usam token aleatório CSPRNG armazenado apenas como hash SHA-256, TTL inicial de 30 min e uso único para iniciar sessão.
2. **Pipeline de upload seguro**: allowlist PDF/JPEG/PNG, validação de magic bytes, normalização de nome, limite de 10 MB configurável, checksum SHA-256, estados `uploaded → quarantined → scanned → ocr_extracted → needs_review/validated → shared → retained/deleted` (ou `rejected` se infectado).
3. **Sem LLM em documentos**: texto OCR nunca entra no contexto do LLM; anexos recebidos no WhatsApp são desviados para quarentena e orientados ao portal.
4. **Contrato `FinanceAdapter`**: interface interna agnóstica (`capabilities`, `quote`, `submit`, `status`, `verifyWebhook`, `normalizeEvent`, `reconcile`, `cancel`).
5. **`ManualFinanceAdapter`** é o adapter padrão até homologação real (Gate G6): gera pacote restrito/tarefa manual, nunca simula aprovação de crédito real e registra protocolo oficial com evidência.

## Consequências
- Conformidade com LGPD (minimização, retenção, trilha de acesso e revogação).
- Transição limpa para Credere/BV/Santander/OEM após contrato e sandbox sem refatorar domínio ou UI.
