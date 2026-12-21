import type { HourlyPrice, PriceKind } from "../domain/types.js";
import type { PriceProvider, PriceProviderRequest, PriceProviderResult } from "./price-provider.js";

interface StromligningMoney {
  value?: number;
}

interface StromligningPriceEntry {
  date?: string;
  price?: StromligningMoney;
  forecast?: boolean;
  resolution?: string;
  details?: {
    electricity?: StromligningMoney;
  };
}

interface PriceSample {
  timestamp: string;
  resolution: string | undefined;
  dkkPerKwh: number;
  kind: PriceKind;
}

interface StromligningPricesResponse {
  priceArea?: string;
  prices?: StromligningPriceEntry[];
}

export interface StromligningPriceProviderOptions {
  fetch: typeof fetch;
  baseUrl?: string;
  priceAreas?: string[];
  apiKey?: string;
}

export class StromligningPriceProvider implements PriceProvider {
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;
  private readonly priceAreas: string[];
  private readonly apiKey: string | undefined;

  constructor(options: StromligningPriceProviderOptions) {
    this.fetchImpl = options.fetch;
    this.baseUrl = options.baseUrl ?? "https://stromligning.dk";
    this.priceAreas = options.priceAreas ?? ["DK1", "DK2"];
    this.apiKey = options.apiKey;
  }

  async getMonthlyPrices(request: PriceProviderRequest): Promise<PriceProviderResult> {
    const areaResults = await Promise.all(
      this.priceAreas.map(async (priceArea) => ({
        priceArea,
        prices: await this.fetchPriceArea(priceArea, request)
      }))
    );

    return {
      prices: averageNationalPrices(areaResults.map((result) => result.prices)),
      assumptions: [
        "Uses Strømligning /api/prices with forecast=true.",
        "Uses details.electricity.value from Strømligning records as the spot-price component.",
        "Does not include Strømligning total price, tariffs, taxes, or VAT.",
        `Calculates a temporary national average by weighting ${this.priceAreas.join(", ")} equally.`,
        "Only hours present in all selected price areas are used. Incomplete known quarter-hour groups are excluded.",
        "Strømligning data requires attribution for published/non-personal use."
      ],
      dataSources: [
        "Data provided by Strømligning. https://stromligning.dk"
      ]
    };
  }

  private async fetchPriceArea(priceArea: string, request: PriceProviderRequest): Promise<HourlyPrice[]> {
    const url = new URL("/api/prices", this.baseUrl);
    url.searchParams.set("from", request.from);
    url.searchParams.set("to", request.to);
    url.searchParams.set("priceArea", priceArea);
    url.searchParams.set("forecast", "true");

    const headers = new Headers();

    if (this.apiKey) {
      headers.set("authorization", `Bearer ${this.apiKey}`);
    }

    const response = await this.fetchImpl(url, { headers });

    if (!response.ok) {
      throw new Error(`Strømligning request failed for ${priceArea}: ${response.status}`);
    }

    const body = (await response.json()) as StromligningPricesResponse;

    if (!Array.isArray(body.prices)) {
      throw new Error(`Strømligning response for ${priceArea} did not include prices.`);
    }

    return aggregateSamplesToHours(
      body.prices.flatMap((entry) => this.toPriceSample(entry, request.from, request.to))
    );
  }

  private toPriceSample(entry: StromligningPriceEntry, inclusiveStart: string, exclusiveEnd: string): PriceSample[] {
    if (!entry.date) {
      return [];
    }

    const date = new Date(entry.date);

    if (Number.isNaN(date.getTime()) || date < new Date(inclusiveStart) || date >= new Date(exclusiveEnd)) {
      return [];
    }

    const dkkPerKwh = this.resolvePrice(entry);

    if (dkkPerKwh === undefined || !Number.isFinite(dkkPerKwh)) {
      return [];
    }

    return [
      {
        timestamp: date.toISOString(),
        resolution: entry.resolution,
        dkkPerKwh,
        kind: entry.forecast === true ? "forecast" : "actual"
      }
    ];
  }

  private resolvePrice(entry: StromligningPriceEntry): number | undefined {
    return entry.details?.electricity?.value;
  }
}

function averageNationalPrices(areaPrices: HourlyPrice[][]): HourlyPrice[] {
  const byTimestamp = new Map<string, HourlyPrice[]>();

  for (const prices of areaPrices) {
    for (const price of prices) {
      const existing = byTimestamp.get(price.timestamp) ?? [];
      existing.push(price);
      byTimestamp.set(price.timestamp, existing);
    }
  }

  return [...byTimestamp.entries()]
    .filter(([, prices]) => prices.length === areaPrices.length)
    .map(([timestamp, prices]) => ({
      timestamp,
      dkkPerKwh: prices.reduce((sum, price) => sum + price.dkkPerKwh, 0) / prices.length,
      kind: resolveKind(prices)
    }))
    .sort((left, right) => left.timestamp.localeCompare(right.timestamp));
}

function resolveKind(prices: HourlyPrice[]): PriceKind {
  return prices.some((price) => price.kind === "forecast") ? "forecast" : "actual";
}

function aggregateSamplesToHours(samples: PriceSample[]): HourlyPrice[] {
  const byHour = new Map<string, PriceSample[]>();
  const uniqueSamples = new Map<string, PriceSample>();
  for (const sample of samples) {
    const existing = uniqueSamples.get(sample.timestamp);
    if (!existing || (existing.kind === "forecast" && sample.kind === "actual")) {
      uniqueSamples.set(sample.timestamp, sample);
    }
  }

  for (const sample of uniqueSamples.values()) {
    const hour = floorToUtcHour(sample.timestamp);
    const existing = byHour.get(hour) ?? [];
    existing.push(sample);
    byHour.set(hour, existing);
  }

  return [...byHour.entries()]
    .filter(([timestamp, hourSamples]) => {
      const startsOnHour = hourSamples.some((sample) => sample.timestamp === timestamp);
      if (hourSamples.length === 1) {
        return startsOnHour && hourSamples[0]!.resolution !== "15m";
      }
      // All four quarters must be present; do not treat a partial hour as actual.
      return hourSamples.length === 4 && hourSamples.every(
        (sample) => Date.parse(sample.timestamp) % 900000 === 0 && sample.resolution !== "1h"
      );
    })
    .map(([timestamp, hourSamples]) => ({
      timestamp,
      dkkPerKwh: hourSamples.reduce((sum, sample) => sum + sample.dkkPerKwh, 0) / hourSamples.length,
      kind: resolveKind(hourSamples)
    }))
    .sort((left, right) => left.timestamp.localeCompare(right.timestamp));
}

function floorToUtcHour(timestamp: string): string {
  const date = new Date(timestamp);
  date.setUTCMinutes(0, 0, 0);
  return date.toISOString();
}
