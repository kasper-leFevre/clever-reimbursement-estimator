import type { RateBreakdown, RateComponentInput } from "./types.js";
import { roundCurrency } from "./rounding.js";

export const DEFAULT_RATE_COMPONENTS: RateComponentInput = {
  netTariffDkkPerKwh: 0.112,
  systemTariffDkkPerKwh: 0.115,
  vatRate: 0.25,
  electricityTaxRefundDkkPerKwh: 0.004
};

export function resolveRateComponents(input?: Partial<RateComponentInput>): RateComponentInput {
  const components = {
    ...DEFAULT_RATE_COMPONENTS,
    ...input
  };

  validateNonNegative("netTariffDkkPerKwh", components.netTariffDkkPerKwh);
  validateNonNegative("systemTariffDkkPerKwh", components.systemTariffDkkPerKwh);
  validateNonNegative("vatRate", components.vatRate);
  validateNonNegative("electricityTaxRefundDkkPerKwh", components.electricityTaxRefundDkkPerKwh);

  return components;
}

export function calculateRateBreakdown(
  spotPriceDkkPerKwh: number,
  components: RateComponentInput
): RateBreakdown {
  const subtotalBeforeVat =
    spotPriceDkkPerKwh + components.netTariffDkkPerKwh + components.systemTariffDkkPerKwh;
  const vat = subtotalBeforeVat * components.vatRate;
  const totalExcludingRefund = subtotalBeforeVat + vat;

  return {
    spotPriceDkkPerKwh,
    netTariffDkkPerKwh: components.netTariffDkkPerKwh,
    systemTariffDkkPerKwh: components.systemTariffDkkPerKwh,
    subtotalBeforeVatDkkPerKwh: roundCurrency(subtotalBeforeVat),
    vatRate: components.vatRate,
    vatDkkPerKwh: roundCurrency(vat),
    totalExcludingElectricityTaxRefundDkkPerKwh: roundCurrency(totalExcludingRefund),
    electricityTaxRefundDkkPerKwh: components.electricityTaxRefundDkkPerKwh,
    totalIncludingElectricityTaxRefundDkkPerKwh: roundCurrency(
      totalExcludingRefund + components.electricityTaxRefundDkkPerKwh
    )
  };
}

function validateNonNegative(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative number.`);
  }
}
