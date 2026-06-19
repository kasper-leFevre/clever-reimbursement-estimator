import { confidenceFromActualShare } from "./confidence.js";
import { countExpectedIncludedHoursForMonth, filterIncludedHours } from "./included-hours.js";
import type { EstimateInput, ReimbursementEstimate } from "./types.js";

const ASSUMPTIONS = [
  "Uses the national reimbursement principle documented by Clever.",
  "Includes only Clever's published reimbursement time windows.",
  "Estimates only the spot-price component per kWh.",
  "Does not include tariffs, transport, taxes, VAT, subscriptions, or customer-specific charges.",
  "Averages provided actual and forecast hourly national spot prices equally.",
  "Does not calculate DK1, DK2, or customer-specific rates.",
  "Full Clever reimbursement-rate composition, rounding, and national weighting details remain open research items."
];

export function estimateMonthlyReimbursement(input: EstimateInput): ReimbursementEstimate {
  const includedHours = filterIncludedHours(input.prices);

  if (includedHours.length === 0) {
    throw new Error("At least one included Clever reimbursement hour is required.");
  }

  const totalRate = includedHours.reduce((sum, hour) => sum + hour.dkkPerKwh, 0);
  const actualHours = includedHours.filter((hour) => hour.kind === "actual").length;
  const forecastHours = includedHours.length - actualHours;
  const expectedHours = countExpectedIncludedHoursForMonth(input.month);
  const estimatedRate = roundCurrency(totalRate / includedHours.length);

  return {
    month: input.month,
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    estimatedRateDkkPerKwh: estimatedRate,
    confidence: confidenceFromActualShare(actualHours, includedHours.length),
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

export function roundCurrency(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function roundRatio(value: number): number {
  return Math.round(value * 1000) / 1000;
}
