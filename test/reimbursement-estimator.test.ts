import assert from "node:assert/strict";
import test from "node:test";

import { filterIncludedHours, isIncludedCleverHour } from "../src/domain/included-hours.js";
import { estimateMonthlyReimbursement } from "../src/domain/reimbursement-estimator.js";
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
  assert.equal(estimate.confidence, "medium");
  assert.deepEqual(estimate.includedHours, {
    total: 3,
    expected: 360,
    coverageRatio: 0.008,
    actual: 2,
    forecast: 1
  });
});
