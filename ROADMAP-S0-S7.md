# WooAuto Roadmap S0 a S7

**Baseado na especificação executável Versão 1.0 • 26/12/2026**  
**Gerente:** Gertrudes (CTO WooTech)  
**Capacidade:** 74 posições alocadas (ajustar após auditoria real)  
**Modelo:** SaaS multiempresa por loja | Dados sintéticos primeiro | FreeLLM dentro de budget

---

## Visão Geral

| Sprint | Duração | Escopo Principal | Gate de Aprovação | Entrega Mínima |
|--------|---------|-----------------|-------------------|----------------|
| **S0** | Semana 1–2 | Auditor WACRM, inventário, licença, build, modelo multiempresa, protótipos | **G0 baseline e ADR** | Repositório fork, SBOM, ADRs, modelo multiempresa no banco |
| **S1** | Semana 3–4 | Estoque, mídia, preços, lojas/RLS e catálogo básico | **G1 isolamento e verdade de estoque** | Telas UI04/UI05, validação VIN, cards veículos, preço versionado |
| **S2** | Semana 5–6 | SDR tools, policy, inbox, funil, handoff, FreeLLM, shadow | **G2 evals e takeover** | Orchestrator SDR, policy guard, inbox automotive, funil Kanban, modo shadow |
| **S3** | Semana 7–8 | Agenda, reserva, simulação, proposta preliminar, follow-up | **G3 concorrência e cálculos** | Agenda com hold TTL, simulador Price, follow-up policy, quotes versionadas |
| **S4** | Semana 9–10 | Portal, cofre, OCR, fluxo manual e mock de financeira | **G4 segurança e LGPD** | Portal documental, vault quarantine, OCR sintético, fluxo manual financeiro |
| **S5** | Semana 11–12 | Piloto controlado, observabilidade, treinamento e fallback | **G5 piloto com KPI** | 1 loja piloto, 100 interações shadow revisadas, KPIs baseline, treinamento vendedor |
| **S6** | Semana 13+ | Integração financeira real contratada, portais, fiscal, financeiro, grupos | **G6 homologação individual** | Conexão financeira real (Credere/BV ou fallback), portais/anúncios, módulos financeiro/fiscal |
| **S7** | Evolução | Voz, CDP, pós-venda, BI, DMS OEM e expansão | Gates por fornecedor e unidade | Voz opcional, avaliação de troca, pós-venda, inteligência gerencial, expansão groups |

---

## S0 - Semana 1-2: Auditor WACRM e Baseline

### Objetivos
- [ ] Freeze do commit upstream (SHA d5b642f01c03696e4fa9b886e89721cfa82b1ba5)
- [ ] Gerar SBOM baseline (já criado: `SBOM-wacrm-0.8.0.json`)
- [ ] Aprovar ADR-001: monólito Next.js/Supabase + worker TypeScript
- [ ] Criar branches: `upstream-readonly`, `develop`, `feature/*`
- [ ] Aplicar migrations 075-077 em ambiente de teste
- [ ] Modelo multiempresa: `auto_groups`, `auto_stores`, `auto_store_members`
- [ ] Protótipos básicos de telas UI01-UI12
- [ ] Definir 74 posições de squad (ajustar após auditoria real)

### Deliverables
- Repositório WooAuto fork com histórico e licença upstream
- `SBOM-wacrm-0.8.0.json` versionado
- ADRs documentados (mínimo: ADR-001, ADR-002, ADR-003)
- Modelo de dados multiempresa no Supabase (groups/stores/members)
- Protótipos de telas com identidade WooAuto (navy/teal/ice-gray)
- Orçamento FreeLLM inicial (modo shadow: R$5/dia, R$1/conversa)
- Checklist G0-ALL aprovado por Gertrudes

### Dependências
- Migrações 075-077 aplicadas
- Acesso ao repositório wacrm-main validado
- Gertrudes aprovar plano de trabalho

---

## S1 - Semana 3-4: Estoque, Mídia e Preços

### Objetivos
- [ ] Telas UI04: Estoque / Pátio (listagem, card/ficha, VIN, placa, modelo/versão, ano, km, preço, custo restrito, mídia, status, filial)
- [ ] Telas UI05: Ficha do Veículo (lote/0 km, chassi unitário, vistoria, histórico declarado, garantia, custo de preparação, disponibilidade real)
- [ ] Integração RLS por loja (store_id) em todas tabelas de estoque
- [ ] Cards automotivos com mídia real (bucket privado auto-vault-quarantine)
- [ ] Preço versionado: `price_version` em `auto_vehicles`
- [ ] Validação VIN único por tenant (quando disponível)
- [ ] Integração com mídia existente (WooChat/NotasAI verificada ou não)
- [ ] Busca textual/facets no estoque

### Deliverables
- Telas UI04/UI05 funcionais com dados sintéticos
- RLS policies isolando por account_id/store_id
- Bucket `auto-vault-quarantine` configurado (privado, sem proxy público)
- Validador de VIN quando dados disponíveis
- Mock de mídia (placeholder com imagens sintéticas)
- Calculadora de preço versionada (client + server)

### Dependências
- S0 concluído e G0 approved
- Migrações 075 aplicadas (grupo/store/vehicle)
- Environment variables de configuração de mídia

---

## S2 - Semana 5-6: SDR Tools, Policy e Handoff

### Objetivos (foco principal do G2)
- [ ] Orchestrator SDR em modo shadow (JSON contract: {intent, next_state, tool, args, customer_reply, evidence_ids})
- [ ] Policy Guard determinístico (validações fora do LLM)
- [ ] Inbox omnichannel com contexto de veículos e takeover atômico
- [ ] Funil Kanban automotivo (estágios: NEW→CONTACTED→QUALIFYING→VEHICLE_SELECTED→NEGOTIATING→READY/HANDOFF→HUMAN_ACTIVE→WON/LOST)
- [ ] Flags paralelas: VISIT (none/held/confirmed/completed/no_show/cancelled), FINANCE (none/draft/.../error)
- [ ] Handoff: disparar se visita confirmada OU cliente pede negociação/fechamento OU ficha enviada
- [ ] Atribuir vendedor por loja/horário/capacidade/rodízio sem discriminação
- [ ] SLA 10 min durante horário comercial, escalonar gerente quando excedido
- [ ] Após takeover, bloquear escrita do SDR; mensagens novas aparecem ao humano

### Deliverables
- `src/lib/auto/sdr-orchestrator.ts` - Orchestrator principal
- `src/lib/auto/policy-guard.ts` - Validações determinísticas
- `src/app/(dashboard)/auto/inbox` - Inbox with vehicle context
- Funil Kanban automotive with motivo de perda e aging
- Sistema de handoff com evidências (snapshot redigido, message_ids, sem CPF/renda)
- Atribuição de vendedor por loja/horário/capacidade
- Race test para AC07 (cliente pede humano)

### Dependências
- S1 concluído (estoque/mídia/preços OK)
- Migrations 076 aplicadas (agenda/finace/vault)
- Agent configs FreeLLM homologados (modo shadow)
- Redaction utilities testados (100% PII removido)

---

## S3 - Semana 7-8: Agenda, Reserva e Simulação

### Objetivos
- [ ] Agenda dia/semana com vendedor e recurso
- [ ] Hold slot com TTL 5 min configurável (via `WOOAUTO_HOLD_TTL_MINUTES`)
- [ ] Transação de reserva idempotente (hold + confirm + cancel em fluxo único)
- [ ] Simulador Price: cálculo determinístico (sem CPF, sem CET falso)
  - Fórmula: `parcela = P*i/(1-(1+i)^(-n))`, i = taxa mensal decimal; i=0 → P/n
  - Exemplo: R$100.000, entrada R$30.000, 48 meses, 1,5% a.m. → ~R$2.056/mês
  - Rotular estimativa sem IOF/tarifas/seguros quando não incluídos
- [ ] Proposta preliminar versionada (quote avec expiration)
- [ ] Follow-up por janela e consentimento: limite 3 contatos em 7 dias (configurável)
- [ ] Templates aprovados quando exigidos
- [ ] Confirmar visita com lembrete autorizado; no-show oferece reagendamento sem insistência

### Deliverables
- `src/worker/wooauto-worker.ts` - Worker durável (Postgres outbox + job leasing FOR UPDATE SKIP LOCKED)
- Calculadora Price (server-side, deterministic)
- Sistema de hold/confirmação/cancelamento idempotente
- Follow-up scheduler com policy de janela 3x7dias
- Simulador de financiamento no UI (apenas indicativa, sem aprovação)
- Métricas de tempo até oportunidade (não apenas número de conversas)

### Dependências
- S2 concluído (SDR tools/policy/handoff OK)
- Budget FreeLLM validado em shadow mode
- Policy de contato 3 em 7 dias definida

---

## S4 - Semana 9-10: Portal, Cofre e OCR

### Objetivos
- [ ] Portal documental cliente: aviso de finalidade, banco(s) escolhidos, OTP, formulário dinâmico, upload, status e revisão
- [ ] Central de documentos: checklist, scan/OCR, revisão humana, acesso temporário, envio autorizado, sem download massivo
- [ ] Cofre documental auto-vault-quarantine: bucket privado, URL assinada curta duração, allowlist PDF/JPEG/PNG, magic bytes, normalização nome, checksum SHA-256, análise antimalware
- [ ] Status workflow: uploaded→quarantined→scanned→ocr_extracted→needs_review/validated→shared→retained/deleted
- [ ] OCR isolado (texto OCR NUNCA entra no contexto LLM)
- [ ] Upload direto para bucket privado por URL assinada (10MB/arquivo configurável)
- [ ] Portal session: OTP verificado no canal verificado, TTL inicial 30min, uso único
- [ ] Upload recebido pelo WhatsApp: impedir espelhamento automático para IA/galeria; canalizar para quarentena ou delete

### Deliverables
- Telas UI08/UI09: Portal documental e Central de documentos
- Bucket `auto-vault-quarantine` no Supabase Storage (private, RLS)
- Assinador de URL short-lived (30min TTL, use once)
- Validador de magic bytes (PDF/JPEG/PNG)
- OCR worker isolado (Tesseract.js ou serviço credenciado)
- Fluxo de quarentena: uploaded → quarantined → scan → ocr_extracted
- Política de retenção por finalidade/contrato (lead inativo 90d, proposta não enviada 30d default)
- DLP test: documento no chat não aparece em prompt/log/mídia pública

### Dependências
- S3 concluído (agenda/reserva/simulação OK)
- Tesseract.js licença verificada (ou serviço alternativo)
- Políticas LGPD/ROPA definidas para documentos

---

## S5 - Semana 11-12: Piloto Controlado e Observabilidade

### Objetivos (validar antes de S6)
- [ ] Piloto com 1 loja apenas (dados sintéticos primeiro)
- [ ] Shadow mode: 100 interações revisadas (amostra mínima proposta)
- [ ] Canary em parte dos leads autorizados (após validação shadow)
- [ ] Humano sempre disponível (fallback)
- [ ] KPIs baseline: tempo de resposta, taxa de conversão, opt-out, divergência de estoque
- [ ] Relatório de coorte e origem (comparar baseline humano)
- [ ] Revisar falsas promessas, abandono e opt-out
- [ ] Não aumentar autonomia se erros críticos

### Deliverables
- Relatório de piloto: 1 loja, dados sintéticos
- Métricas: P95 primeira resposta interna < 5s (quando provedor disponível)
- Webhook persistido P95 < 1s
- 99,5% disponibilidade mensal MVP (medição explícita)
- Zero vazamento e promessa falsa em testes críticos
- 100% ações financeiras auditadas
- 100% handoffs com evidência
- Autonomia medida = interações elegíveis resolvidas sem humano / elegíveis (excluir fraude/exceções)
- Critérios go/no-go para avançar para S6

### Dependências
- S4 concluído (portal/cofre/OCR OK)
- FreeLLM shadow mode com 100+ interações revisadas
- KPIs de baseline definidos
- Testes adversariais (eval jailbreak, prompt injection, preço inventado, duplicação, vazamento)

---

## S6 - Semana 13+: Integrações Financeiras e Grupos

### Objetivos
- [ ] Integração financeira real contratada (Credere API demo/sandbox ou Banco BV/partner)
- [ ] Demais bancos: PAN, Itaú, Safra, Bradesco (verificar elegibilidade, fluxo e preço)
- [ ] Portais e anúncios: mapeamento, publicação/pausa, erros, reconciliacao, leads por origem
- [ ] Gestão financeira: pagar/receber, despesas por veículo, fluxo caixa, DRE gerencial, comissão, conciliação
- [ ] Fiscal: integração NotasAI ou provedor credenciado, NF-e, XML/DANFE, retorno SEFAZ, cancelamento por humano
- [ ] Grupos de lojas: multi-store, relatórios agregados, políticas compartilhadas
- [ ] Voz opcional: ligações permitidas, transcrição redigida, opt-out, resumo, fallback humano
- [ ] Avaliação de troca: ficha, fotos, km, referência FIPE licenciada, avaliação humana, validade

### Deliverables
- Conexão financeira homologada (mínimo 1 banco)
- Portais/anúncios operacionais para a loja piloto
- Módulo financeiro completo (P1 imutável postings + adjustments)
- Módulo fiscal NF-e/XML/DANFE com retorno SEFAZ
- Gestão de comissões e DRE gerencial
- Avaliação de troca integrada (referência FIPE licenciada)
- Módulo voz (opcional, dependendo de custos/licenças)
- Expansão para grupos de lojas (multi-store/RLS)

### Dependências
- S5 aprovado (piloto com KPIs validados)
- Contratos bancários homologados
- DPA/ROPA aprovados para integrações financeiras
- Auditoría LGPD completada

---

## S7 - Evolução: Voz, CDP, Pós-Venda e BI

### Objetivos (roadmap de longo prazo)
- [ ] Voz: LiveKit Agents JS + SIP etapa P2 (verificar custos/licenças)
- [ ] CDP: Customer Data Platform - identidade única e contexto contextualizado
- [ ] Pós-venda: Pesquisa satisfação, garantia, campanhas consentidas, coortes e atribuição
- [ ] BI: Painéis gerenciais, métricas de desempenho, integrações
- [ ] DMS OEM: Integração com DMS de OEM (montadoras)
- [ ] Expansão internacional: adaptação para outros mercados

### Deliverables (S7+)
- Módulo voz opcional (se custos/licenças permitirem)
- CDP with unified customer identity across channels
- Dashboard de pós-venda com coortes e retenção
- Painéis BI para gerentes e executivos
- Integrações DMS OEM (se houver demanda de concessionárias)
- Expansão para grupos maiores com DMS legado

### Fatores de Decisão para S7
- Receita do piloto S5-S6
- Aceite do mercado de voz/LiveKit
- Custo-benefício das integrações adicionais
- Demanda de concessionárias/grupos maiores
- Novas resoluções regulatórias

---

## Transições entre Sprints

| De → | Condição de transição |
|------|----------------------|
| S0 → S1 | G0 approved + migrations 075-077 OK |
| S1 → S2 | Telas UI04/UI05 + RLS validadas |
| S2 → S3 | Orchestrator shadow + policy guard testados (100 interações) |
| S3 → S4 | Agenda/hold/simulação funcionando em loja de teste |
| S4 → S5 | Portal/documentos + OCR + LGPD aprovados |
| S5 → S6 | KPIs do piloto validados + Gertrudes aprova relatório |
| S6 → S7 | Contratos financeiros homologados + demanda comprovada |

---

## Indicadores de Sucesso por Sprint

| Sprint | Meta Indicativa | Medição | Observação |
|--------|----------------|---------|------------|
| S0 | Repositório fork + SBOM | Git tag + JSON | Baseline para todos |
| S1 | Telas UI04/UI05 + RLS | Playwright + manual | Dados sintéticos OK |
| S2 | Orchestrator shadow 100 interações | Eval adversarial + transcript | FreeLLM dentro de budget |
| S3 | Simulador Price + follow-up policy | Testes unitários + manual | Sem promessas de aprovação |
| S4 | Portal + vault + OCR | DLP test + scan fixtures | LGPD compliance |
| S5 | Piloto 1 loja + KPIs | Coorte + baseline humano | Meta: 80-90% rotina elegível |
| S6 | Integração financeira + portais | Homologação por banco | Contratos individuais |
| S7 | Decisão baseada em dados S5-S6 | Métricas de negócio | Não promessa de calendário |

---

## Rollback em Cada Sprint

Todo sprint deve ter:
- [ ] Branch feature isolada
- [ ] Migration expand-contract compatível (não quebra DB)
- [ ] Runbook de rollback documentado
- [ ] Testes de rollback em ambiente de staging
- [ ] Feature flag para desabilitar novo módulo
- [ ] Monitoramento de erros aumentado durante lançamento
- [ ] Backup banco de dados antes de mudanças críticas

---

## Orçamento Estimado por Loja (Mensal)

| Categoria | Custo Estimado (R$) | Observação |
|-----------|---------------------|------------|
| Mensageria WhatsApp | 2.000-5.000 | Dependência do volume de conversas |
| Tokens FreeLLM | 1.000-3.000 | Modo shadow: baixo; ativo: maior |
| OCR (Tesseract/serviço) | 500-1.500 | Por volume de documentos |
| Storage privado | 100-500 | Bucket auto-vault-quarantine |
| APIs Financeiras | 0-2.000 | Fallback manual = 0; Credere/BV = taxa |
| Voice (opcional) | 0-3.000 | LiveKit/SIP dependendo de uso |
| Supabase/Postgres | 0* | Incluído no plano Supabase |
| Desenvolvimento | Variável | Custo inicial de implementação |
| **Total/Mês** | **~3.600-14.500** | *Sem conta própria; custo Supabase separado |

---

**Nota:** Todos os custos são estimativas iniciais. Medir custo real por loja antes de plano de escala. Não pressupor que FreeLLM ou integrações são gratuitos.