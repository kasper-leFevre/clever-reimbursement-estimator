import { confidenceFromActualShare } from "./confidence.js";
import { countExpectedIncludedHoursForMonth, filterIncludedHours } from "./included-hours.js";
import { calculateRateBreakdown, resolveRateComponents } from "./rate-components.js";
import { roundCurrency, roundRatio } from "./rounding.js";
import { monthRangeUtc } from "./month.js";
import { estimateEnergySurcharge } from "./energy-surcharge.js";
import type { HourlyPrice, EstimateInput, ReimbursementEstimate } from "./types.js";

const ASSUMPTIONS = [
  "Uses the national reimbursement principle documented by Clever.",
  "Includes only Clever's published reimbursement time windows.",
  "Estimates the spot-price component per kWh and derives total rates from configured tariff/refund components.",
  "Does not include subscriptions, fixed fees, or customer-specific kWh usage.",
  "Averages provided actual and forecast hourly national spot prices equally.",
  "Does not calculate DK1, DK2, or customer-specific rates.",
  "Full Clever national weighting details remain open research items.",
  "Estimates the energy surcharge using all available monthly spot-price hours including VAT, without tariffs or taxes.",
  "Missing hours are not imputed; incomplete coverage is an estimate based on available data, not a full-month forecast.",
  "Confidence is a heuristic based on actual hours as a share of the entire expected month."
];

export function estimateMonthlyReimbursement(input: EstimateInput): ReimbursementEstimate {
  const prices = normalizeMonthlyPrices(input);
  const includedHours = filterIncludedHours(prices);

  const totalRate = includedHours.reduce((sum, hour) => sum + hour.dkkPerKwh, 0);
  const actualHours = includedHours.filter((hour) => hour.kind === "actual").length;
  const forecastHours = includedHours.length - actualHours;
  const expectedHours = countExpectedIncludedHoursForMonth(input.month);
  const estimatedRate = includedHours.length ? roundCurrency(totalRate / includedHours.length) : null;
  const components = resolveRateComponents(input.rateComponents);
  const rateBreakdown = estimatedRate === null ? null : calculateRateBreakdown(estimatedRate, components);

  return {
    month: input.month,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    estimatedRateDkkPerKwh: estimatedRate,
    rateBreakdown,
    energySurcharge: estimateEnergySurcharge(input.month, prices, components.vatRate),
    confidence: confidenceFromActualShare(actualHours, expectedHours),
    includedHours: {
      total: includedHours.length,
      expected: expectedHours,
      coverageRatio: roundRatio(includedHours.length / expectedHours),
      actual: actualHours,
      forecast: forecastHours
    },
    assumptions: [...ASSUMPTIONS, ...(input.assumptions ?? [])]
  };
}

/** Only count unique, valid whole hours in the selected Danish calendar month. */
function normalizeMonthlyPrices(input: EstimateInput): HourlyPrice[] {
  const range = monthRangeUtc(input.month);
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);
  const byTime = new Map<number, HourlyPrice>();

  for (const price of input.prices) {
    const time = Date.parse(price.timestamp);
    if (!Number.isFinite(time) || time < from || time >= to || time % 3600000 !== 0 ||
        !Number.isFinite(price.dkkPerKwh) || (price.kind !== "actual" && price.kind !== "forecast")) {
      continue;
    }
    const existing = byTime.get(time);
    if (!existing || (existing.kind === "forecast" && price.kind === "actual")) {
      byTime.set(time, price);
    }
  }

  return [...byTime.values()];
}
