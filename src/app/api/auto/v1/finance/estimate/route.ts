import { autoError, autoOk, getRequestId } from "@/lib/auto/api-helpers";
import {
  calculateFinanceEstimate,
  FinanceValidationError,
} from "@/lib/auto/finance-calculator";

/**
 * POST /api/auto/v1/finance/estimate
 * Deterministic Price simulation in BRL cents. No CPF accepted/required.
 * Never claims CET or credit approval (AC08).
 */
export async function POST(req: Request) {
  const requestId = getRequestId(req);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return autoError(422, "INVALID_JSON", "Payload inválido.", requestId);
  }

  try {
    const result = calculateFinanceEstimate({
      priceCents: Number(body.price_cents),
      downPaymentCents: Number(body.down_payment_cents),
      tradeInValueCents: body.trade_in_value_cents !== undefined ? Number(body.trade_in_value_cents) : 0,
      financedFeesCents: body.financed_fees_cents !== undefined ? Number(body.financed_fees_cents) : 0,
      termMonths: Number(body.term_months),
      monthlyRateDecimal: Number(body.monthly_rate_decimal),
    });
    return autoOk(result, requestId);
  } catch (err) {
    if (err instanceof FinanceValidationError) {
      return autoError(422, err.code, err.message, requestId);
    }
    return autoError(500, "INTERNAL", "Erro ao calcular estimativa.", requestId);
  }
}
