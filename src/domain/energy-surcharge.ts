import { confidenceFromActualShare } from "./confidence.js";
import { monthRangeUtc } from "./month.js";
import { roundCurrency, roundRatio } from "./rounding.js";
import type { EnergySurchargeEstimate, HourlyPrice } from "./types.js";

// Clever's published monthly energy surcharge threshold, including VAT.
// https://clever.dk/satser-tillaeg-og-priser/energitillaeg/
export const ENERGY_SURCHARGE_THRESHOLD_DKK_PER_KWH = 0.89;

/** Prices must already be normalized to unique hours within the selected month. */
export function estimateEnergySurcharge(
  month: string,
  prices: HourlyPrice[],
  vatRate: number
): EnergySurchargeEstimate {
  const range = monthRangeUtc(month);
  const expected = (Date.parse(range.to) - Date.parse(range.from)) / 3600000;
  const actual = prices.filter((price) => price.kind === "actual").length;
  const total = prices.length;
  if (total === 0) {
    throw new Error("At least one monthly spot-price hour is required.");
  }
  const average = prices.reduce((sum, price) => sum + price.dkkPerKwh, 0) / total;
  const includingVat = average * (1 + vatRate);
  return {
    averageSpotPriceDkkPerKwh: roundCurrency(average),
    averageSpotPriceIncludingVatDkkPerKwh: roundCurrency(includingVat),
    thresholdDkkPerKwh: ENERGY_SURCHARGE_THRESHOLD_DKK_PER_KWH,
    estimatedRateDkkPerKwh: roundCurrency(Math.max(0, includingVat - ENERGY_SURCHARGE_THRESHOLD_DKK_PER_KWH)),
    confidence: confidenceFromActualShare(actual, expected),
    hours: {
      total,
      expected,
      coverageRatio: roundRatio(total / expected),
      actual,
      forecast: total - actual,
      missing: expected - total
    }
  };
}
