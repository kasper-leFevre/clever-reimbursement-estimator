import { currentCleverMonth, monthRangeUtc } from "./domain/month.js";
import { estimateMonthlyReimbursement } from "./domain/reimbursement-estimator.js";
import type { EstimateInput, RateComponentInput } from "./domain/types.js";
import { StromligningPriceProvider } from "./providers/stromligning.js";

interface Env {
  STROMLIGNING_API_KEY?: string;
}

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body, null, 2), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...init.headers
    }
  });
}

function badRequest(message: string): Response {
  return jsonResponse({ error: message }, { status: 400 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return jsonResponse({ status: "ok" });
    }

    if (request.method === "GET" && url.pathname === "/estimate/current") {
      return estimateCurrentMonth(url, env);
    }

    if (request.method !== "POST" || url.pathname !== "/estimate") {
      return jsonResponse(
        {
          error: "Not found",
          endpoints: {
            health: "GET /health",
            currentEstimate: "GET /estimate/current?month=YYYY-MM",
            estimate: "POST /estimate"
          }
        },
        { status: 404 }
      );
    }

    let payload: EstimateInput;

    try {
      payload = (await request.json()) as EstimateInput;
    } catch {
      return badRequest("Request body must be valid JSON.");
    }

    if (!payload.month || !Array.isArray(payload.prices)) {
      return badRequest("Request body must include month and prices.");
    }

    try {
      const estimate = estimateMonthlyReimbursement(payload);

      return jsonResponse({
        estimate
      });
    } catch (error) {
      return badRequest(error instanceof Error ? error.message : "Unable to estimate reimbursement.");
    }
  }
};

async function estimateCurrentMonth(url: URL, env: Env): Promise<Response> {
  const month = url.searchParams.get("month") ?? currentCleverMonth();
  const priceAreas = parsePriceAreas(url.searchParams.get("priceAreas"));
  const rateComponents = parseRateComponents(url.searchParams);

  if (rateComponents instanceof Error) {
    return badRequest(rateComponents.message);
  }

  let range;

  try {
    range = monthRangeUtc(month);
  } catch (error) {
    return badRequest(error instanceof Error ? error.message : "Invalid month.");
  }

  const providerOptions = {
    fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
    priceAreas
  };
  const provider = new StromligningPriceProvider(
    env.STROMLIGNING_API_KEY === undefined
      ? providerOptions
      : {
          ...providerOptions,
          apiKey: env.STROMLIGNING_API_KEY
        }
  );

  try {
    const providerResult = await provider.getMonthlyPrices(range);
    const estimate = estimateMonthlyReimbursement({
      month,
      generatedAt: new Date().toISOString(),
      prices: providerResult.prices,
      rateComponents,
      assumptions: providerResult.assumptions
    });

    return jsonResponse({
      estimate: {
        ...estimate,
        energySurcharge: priceAreas.length === 2 && priceAreas.includes("DK1") && priceAreas.includes("DK2")
          ? estimate.energySurcharge
          : null,
        dataSources: providerResult.dataSources
      }
    });
  } catch (error) {
    return jsonResponse(
      {
        error: error instanceof Error ? error.message : "Unable to estimate reimbursement from real data."
      },
      { status: 502 }
    );
  }
}

function parseRateComponents(params: URLSearchParams): Partial<RateComponentInput> | Error {
  const mappings = [
    ["netTariffDkkPerKwh", "netTariffDkkPerKwh"],
    ["systemTariffDkkPerKwh", "systemTariffDkkPerKwh"],
    ["vatRate", "vatRate"],
    ["electricityTaxRefundDkkPerKwh", "electricityTaxRefundDkkPerKwh"]
  ] as const;
  const components: Partial<RateComponentInput> = {};

  for (const [queryName, componentName] of mappings) {
    const value = params.get(queryName);

    if (value === null || value === "") {
      continue;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed) || parsed < 0) {
      return new Error(`${queryName} must be a non-negative number.`);
    }

    components[componentName] = parsed;
  }

  return components;
}

function parsePriceAreas(value: string | null): string[] {
  if (value === null || value === "") {
    return ["DK1", "DK2"];
  }

  return [...new Set(value
    .split(",")
    .map((area) => area.trim().toUpperCase())
    .filter((area) => area.length > 0))];
}
