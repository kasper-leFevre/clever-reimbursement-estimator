import assert from "node:assert/strict";
import test from "node:test";

import worker from "../src/index.js";

test("POST /estimate exposes surcharge alongside the original reimbursement fields", async () => {
  const request = new Request("https://example.test/estimate", {
    method: "POST",
    body: JSON.stringify({
      month: "2026-12",
      prices: [
        { timestamp: "2026-12-01T00:00:00Z", dkkPerKwh: 1, kind: "actual" },
        { timestamp: "2026-12-01T17:00:00Z", dkkPerKwh: 3, kind: "forecast" }
      ]
    })
  });
  const response = await worker.fetch(request, {});
  assert.equal(response.status, 200);
  const body = await response.json() as { estimate: { estimatedRateDkkPerKwh: number; energySurcharge: { estimatedRateDkkPerKwh: number } } };
  assert.equal(body.estimate.estimatedRateDkkPerKwh, 1);
  assert.equal(body.estimate.energySurcharge.estimatedRateDkkPerKwh, 1.61);
});

test("GET /estimate/current only exposes national surcharge for both Danish areas", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({
    prices: [{ date: "2026-12-01T00:00:00Z", resolution: "1h", details: { electricity: { value: 1 } } }]
  })));
  const national = await worker.fetch(new Request("https://example.test/estimate/current?month=2026-12"), {});
  const nationalBody = await national.json() as { estimate: { energySurcharge: { estimatedRateDkkPerKwh: number } } };
  assert.equal(national.status, 200);
  assert.equal(nationalBody.estimate.energySurcharge.estimatedRateDkkPerKwh, 0.36);

  const local = await worker.fetch(new Request("https://example.test/estimate/current?month=2026-12&priceAreas=DK1"), {});
  const localBody = await local.json() as { estimate: { energySurcharge: null; estimatedRateDkkPerKwh: number } };
  assert.equal(local.status, 200);
  assert.equal(localBody.estimate.energySurcharge, null);
  assert.equal(localBody.estimate.estimatedRateDkkPerKwh, 1);
});

test("a daytime price supports a surcharge without a reimbursement rate", async () => {
  const response = await worker.fetch(new Request("https://example.test/estimate", {
    method: "POST",
    body: JSON.stringify({
      month: "2026-12",
      prices: [{ timestamp: "2026-12-01T12:00:00Z", dkkPerKwh: 1, kind: "actual" }]
    })
  }), {});
  assert.equal(response.status, 200);
  const { estimate } = await response.json() as { estimate: import("../src/domain/types.js").ReimbursementEstimate };
  assert.equal(estimate.rateBreakdown, null);
  assert.equal(estimate.estimatedRateDkkPerKwh, null);
  assert.equal(estimate.includedHours.total, 0);
  assert.equal(estimate.energySurcharge.estimatedRateDkkPerKwh, 0.36);
});
