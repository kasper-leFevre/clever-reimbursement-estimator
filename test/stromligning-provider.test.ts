import assert from "node:assert/strict";
import test from "node:test";

import { monthRangeUtc } from "../src/domain/month.js";
import { StromligningPriceProvider } from "../src/providers/stromligning.js";

test("creates UTC month ranges", () => {
  assert.deepEqual(monthRangeUtc("2026-06"), {
    month: "2026-06",
    from: "2026-05-31T22:00:00.000Z",
    to: "2026-06-30T22:00:00.000Z"
  });
});

test("maps Strømligning DK1 and DK2 prices to an equal-weighted national average", async () => {
  const requestedUrls: string[] = [];
  const fetchMock: typeof fetch = async (input) => {
    const url = new URL(input.toString());
    requestedUrls.push(url.toString());
    const priceArea = url.searchParams.get("priceArea");

    return new Response(
      JSON.stringify({
        priceArea,
        prices: [
          {
            date: "2026-06-01T00:00:00.000Z",
            resolution: "1h",
            price: { value: priceArea === "DK1" ? 1 : 3 },
            details: {
              electricity: { value: priceArea === "DK1" ? 0.5 : 1.5 }
            }
          },
          {
            date: "2026-06-01T11:00:00.000Z",
            forecast: true,
            price: { value: priceArea === "DK1" ? 2 : 4 },
            details: {
              electricity: { value: priceArea === "DK1" ? 1 : 3 }
            }
          },
          {
            date: "2026-06-01T11:15:00.000Z",
            resolution: "15m",
            forecast: true,
            details: {
              electricity: { value: priceArea === "DK1" ? 3 : 5 }
            }
          },
          {
            date: "2026-06-01T11:30:00.000Z",
            resolution: "15m",
            forecast: true,
            details: { electricity: { value: priceArea === "DK1" ? 1 : 3 } }
          },
          {
            date: "2026-06-01T11:45:00.000Z",
            resolution: "15m",
            forecast: true,
            details: { electricity: { value: priceArea === "DK1" ? 3 : 5 } }
          },
          {
            date: "2026-06-01T12:00:00.000Z",
            resolution: "15m",
            details: { electricity: { value: 100 } }
          },
          ...(priceArea === "DK1" ? [{
            date: "2026-06-01T13:00:00.000Z",
            resolution: "1h",
            details: { electricity: { value: 100 } }
          }] : []),
          {
            date: "2026-07-01T00:00:00.000Z",
            details: {
              electricity: { value: 999 }
            }
          }
        ]
      }),
      { status: 200 }
    );
  };

  const provider = new StromligningPriceProvider({
    fetch: fetchMock,
    priceAreas: ["DK1", "DK2"]
  });

  const result = await provider.getMonthlyPrices({
    month: "2026-06",
    from: "2026-06-01T00:00:00.000Z",
    to: "2026-07-01T00:00:00.000Z"
  });

  assert.equal(requestedUrls.length, 2);
  assert.equal(new URL(requestedUrls[0]!).searchParams.get("forecast"), "true");
  assert.equal(new URL(requestedUrls[0]!).searchParams.get("aggregation"), null);
  assert.deepEqual(result.prices, [
    {
      timestamp: "2026-06-01T00:00:00.000Z",
      dkkPerKwh: 1,
      kind: "actual"
    },
    {
      timestamp: "2026-06-01T11:00:00.000Z",
      dkkPerKwh: 3,
      kind: "forecast"
    }
  ]);
  assert.equal(result.dataSources[0], "Data provided by Strømligning. https://stromligning.dk");
});
