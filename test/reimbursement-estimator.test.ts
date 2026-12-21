import assert from "node:assert/strict";
import test from "node:test";

import { filterIncludedHours, isIncludedCleverHour } from "../src/domain/included-hours.js";
import { estimateMonthlyReimbursement } from "../src/domain/reimbursement-estimator.js";
import { currentCleverMonth, monthRangeUtc } from "../src/domain/month.js";
import type { HourlyPrice } from "../src/domain/types.js";

test("includes night hours all year", () => {
  assert.equal(isIncludedCleverHour(new Date("2025-12-31T23:00:00.000Z")), true);
  assert.equal(isIncludedCleverHour(new Date("2026-01-01T04:00:00.000Z")), true);
  assert.equal(isIncludedCleverHour(new Date("2026-01-01T05:00:00.000Z")), false);
});

test("includes extra midday hours from April through September", () => {
  assert.equal(isIncludedCleverHour(new Date("2026-06-01T09:00:00.000Z")), true);
  assert.equal(isIncludedCleverHour(new Date("2026-06-01T14:00:00.000Z")), true);
  assert.equal(isIncludedCleverHour(new Date("2026-06-01T15:00:00.000Z")), false);
  assert.equal(isIncludedCleverHour(new Date("2026-10-01T11:00:00.000Z")), false);
});

test("filters prices to Clever reimbursement windows", () => {
  const prices: HourlyPrice[] = [
    { timestamp: "2026-06-01T00:00:00.000Z", dkkPerKwh: 1.1, kind: "actual" },
    { timestamp: "2026-06-01T10:00:00.000Z", dkkPerKwh: 9.9, kind: "actual" },
    { timestamp: "2026-06-01T11:00:00.000Z", dkkPerKwh: 1.3, kind: "forecast" }
  ];

  assert.deepEqual(
    filterIncludedHours(prices).map((hour) => hour.hour),
    [2, 12, 13]
  );
});

test("estimates monthly reimbursement from included actual and forecast hours", () => {
  const estimate = estimateMonthlyReimbursement({
    month: "2026-06",
    generatedAt: "2026-06-18T10:00:00.000Z",
    prices: [
      { timestamp: "2026-06-01T00:00:00.000Z", dkkPerKwh: 1, kind: "actual" },
      { timestamp: "2026-06-01T01:00:00.000Z", dkkPerKwh: 2, kind: "actual" },
      { timestamp: "2026-06-01T11:00:00.000Z", dkkPerKwh: 3, kind: "forecast" },
      { timestamp: "2026-06-01T18:00:00.000Z", dkkPerKwh: 100, kind: "forecast" }
    ]
  });

  assert.equal(estimate.estimatedRateDkkPerKwh, 2);
  assert.deepEqual(estimate.rateBreakdown, {
    spotPriceDkkPerKwh: 2,
    netTariffDkkPerKwh: 0.112,
    systemTariffDkkPerKwh: 0.115,
    subtotalBeforeVatDkkPerKwh: 2.227,
    vatRate: 0.25,
    vatDkkPerKwh: 0.5568,
    totalExcludingElectricityTaxRefundDkkPerKwh: 2.7838,
    electricityTaxRefundDkkPerKwh: 0.004,
    totalIncludingElectricityTaxRefundDkkPerKwh: 2.7878
  });
  assert.equal(estimate.confidence, "low");
  assert.deepEqual(estimate.includedHours, {
    total: 3,
    expected: 360,
    coverageRatio: 0.008,
    actual: 2,
    forecast: 1
  });
});

test("calculates total reimbursement rates using Clever June 2026 components", () => {
  const estimate = estimateMonthlyReimbursement({
    month: "2026-06",
    generatedAt: "2026-07-01T10:00:00.000Z",
    rateComponents: {
      netTariffDkkPerKwh: 0.112,
      systemTariffDkkPerKwh: 0.115,
      vatRate: 0.25,
      electricityTaxRefundDkkPerKwh: 0.004
    },
    prices: [
      { timestamp: "2026-06-01T00:00:00.000Z", dkkPerKwh: 0.596, kind: "actual" }
    ]
  });

  assert.ok(estimate.rateBreakdown);
  assert.equal(estimate.rateBreakdown.spotPriceDkkPerKwh, 0.596);
  assert.equal(estimate.rateBreakdown.vatDkkPerKwh, 0.2058);
  assert.equal(estimate.rateBreakdown.totalExcludingElectricityTaxRefundDkkPerKwh, 1.0288);
  assert.equal(estimate.rateBreakdown.totalIncludingElectricityTaxRefundDkkPerKwh, 1.0328);
});

test("energy surcharge uses all hours, VAT only, and the published threshold", () => {
  const estimate = estimateMonthlyReimbursement({
    month: "2026-12",
    rateComponents: { netTariffDkkPerKwh: 9, systemTariffDkkPerKwh: 8, electricityTaxRefundDkkPerKwh: 7 },
    prices: [
      { timestamp: "2026-12-01T00:00:00Z", dkkPerKwh: 1, kind: "actual" },
      { timestamp: "2026-12-01T17:00:00Z", dkkPerKwh: 3, kind: "forecast" }
    ]
  });
  assert.equal(estimate.estimatedRateDkkPerKwh, 1);
  assert.deepEqual(estimate.energySurcharge, {
    averageSpotPriceDkkPerKwh: 2,
    averageSpotPriceIncludingVatDkkPerKwh: 2.5,
    thresholdDkkPerKwh: 0.89,
    estimatedRateDkkPerKwh: 1.61,
    confidence: "low",
    hours: { total: 2, expected: 744, coverageRatio: 0.003, actual: 1, forecast: 1, missing: 742 }
  });
});

test("energy surcharge cannot be negative", () => {
  for (const price of [-1, 0.5, 0.712]) {
    const estimate = estimateMonthlyReimbursement({
      month: "2026-12",
      prices: [{ timestamp: "2026-12-01T00:00:00Z", dkkPerKwh: price, kind: "actual" }]
    });
    assert.equal(estimate.energySurcharge.estimatedRateDkkPerKwh, 0);
  }
});

test("uses Danish month boundaries and unique hours, preferring actual over forecast", () => {
  const estimate = estimateMonthlyReimbursement({
    month: "2026-12",
    prices: [
      { timestamp: "2026-11-30T23:00:00Z", dkkPerKwh: 1, kind: "actual" },
      { timestamp: "2026-12-01T00:00:00+01:00", dkkPerKwh: 99, kind: "forecast" },
      { timestamp: "2026-11-30T22:00:00Z", dkkPerKwh: 99, kind: "actual" },
      { timestamp: "2026-12-31T23:00:00Z", dkkPerKwh: 99, kind: "actual" }
    ]
  });
  assert.equal(estimate.energySurcharge.hours.total, 1);
  assert.equal(estimate.energySurcharge.averageSpotPriceDkkPerKwh, 1);
  assert.equal(estimate.includedHours.total, 1);
  assert.equal(estimate.confidence, "low");
  assert.equal(currentCleverMonth(new Date("2026-11-30T23:00:00Z")), "2026-12");
});

test("complete DST months include the correct number of hours and high confidence", () => {
  for (const [month, expected] of [["2026-03", 743], ["2026-10", 745]] as const) {
    const range = monthRangeUtc(month);
    const prices: HourlyPrice[] = [];
    for (let t = Date.parse(range.from); t < Date.parse(range.to); t += 3600000) {
      prices.push({ timestamp: new Date(t).toISOString(), dkkPerKwh: 1, kind: "actual" });
    }
    const estimate = estimateMonthlyReimbursement({ month, prices });
    assert.equal(estimate.confidence, "high");
    assert.equal(estimate.energySurcharge.confidence, "high");
    assert.equal(estimate.energySurcharge.hours.expected, expected);
    assert.equal(estimate.energySurcharge.hours.missing, 0);
    assert.equal(estimate.energySurcharge.hours.coverageRatio, 1);
  }
});
