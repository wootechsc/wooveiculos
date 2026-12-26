// ============================================================
// WooAuto Indicative Financing Simulator (Tabela Price)
// Exact integer cents arithmetic & explicit half-up rounding.
// NEVER claims CET, credit approval or binding bank offer.
// ============================================================

export interface FinanceEstimateInput {
  priceCents: number;
  downPaymentCents: number;
  tradeInValueCents?: number;
  financedFeesCents?: number;
  termMonths: number;
  monthlyRateDecimal: number; // e.g. 0.015 for 1.5% a.m.
}

export interface FinanceEstimateResult {
  priceCents: number;
  downPaymentCents: number;
  tradeInValueCents: number;
  financedFeesCents: number;
  principalCents: number;
  termMonths: number;
  monthlyRateDecimal: number;
  monthlyInstallmentCents: number;
  totalFinancedPayableCents: number;
  totalWithDownPaymentCents: number;
  isCet: false;
  isOffer: false;
  disclaimer: string;
  calculatedAt: string;
}

export class FinanceValidationError extends Error {
  readonly status = 422 as const;
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "FinanceValidationError";
    this.code = code;
  }
}

export const FINANCE_DISCLAIMER =
  "Estimativa indicativa sem IOF, tarifas, seguros ou registro. Não representa CET nem oferta/aprovação de crédito.";

export function calculateFinanceEstimate(
  input: FinanceEstimateInput,
  now: Date = new Date(),
): FinanceEstimateResult {
  const {
    priceCents,
    downPaymentCents,
    tradeInValueCents = 0,
    financedFeesCents = 0,
    termMonths,
    monthlyRateDecimal,
  } = input;

  if (!Number.isInteger(priceCents) || priceCents <= 0) {
    throw new FinanceValidationError(
      "INVALID_PRICE",
      "O preço do veículo deve ser um valor positivo em centavos.",
    );
  }
  if (
    !Number.isInteger(downPaymentCents) ||
    downPaymentCents < 0 ||
    downPaymentCents > priceCents
  ) {
    throw new FinanceValidationError(
      "INVALID_DOWN_PAYMENT",
      "A entrada deve estar entre R$ 0,00 e o preço do veículo.",
    );
  }
  if (!Number.isInteger(tradeInValueCents) || tradeInValueCents < 0) {
    throw new FinanceValidationError(
      "INVALID_TRADE_IN",
      "O valor de troca confirmado não pode ser negativo.",
    );
  }
  if (!Number.isInteger(financedFeesCents) || financedFeesCents < 0) {
    throw new FinanceValidationError(
      "INVALID_FEES",
      "Custos financiados não podem ser negativos.",
    );
  }
  if (!Number.isInteger(termMonths) || termMonths < 1 || termMonths > 120) {
    throw new FinanceValidationError(
      "INVALID_TERM",
      "O prazo deve ser um número inteiro entre 1 e 120 meses.",
    );
  }
  if (
    !Number.isFinite(monthlyRateDecimal) ||
    monthlyRateDecimal < 0 ||
    monthlyRateDecimal > 0.25
  ) {
    throw new FinanceValidationError(
      "INVALID_RATE",
      "A taxa mensal hipotética deve estar entre 0% e 25% a.m.",
    );
  }

  const rawPrincipal =
    priceCents - downPaymentCents - tradeInValueCents + financedFeesCents;
  if (rawPrincipal < 0) {
    throw new FinanceValidationError(
      "INVALID_PRINCIPAL",
      "Entrada e troca somadas excedem o valor do veículo + custos financiados.",
    );
  }

  let monthlyInstallmentCents = 0;
  if (rawPrincipal === 0) {
    monthlyInstallmentCents = 0;
  } else if (monthlyRateDecimal === 0) {
    // Explicit half-up rounding in cents
    monthlyInstallmentCents = Math.round(rawPrincipal / termMonths);
  } else {
    const i = monthlyRateDecimal;
    const factor = Math.pow(1 + i, -termMonths);
    const installment = (rawPrincipal * i) / (1 - factor);
    monthlyInstallmentCents = Math.round(installment);
  }

  const totalFinancedPayableCents = monthlyInstallmentCents * termMonths;
  const totalWithDownPaymentCents =
    totalFinancedPayableCents + downPaymentCents + tradeInValueCents;

  return {
    priceCents,
    downPaymentCents,
    tradeInValueCents,
    financedFeesCents,
    principalCents: rawPrincipal,
    termMonths,
    monthlyRateDecimal,
    monthlyInstallmentCents,
    totalFinancedPayableCents,
    totalWithDownPaymentCents,
    isCet: false,
    isOffer: false,
    disclaimer: FINANCE_DISCLAIMER,
    calculatedAt: now.toISOString(),
  };
}

export function formatBrlCents(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}
