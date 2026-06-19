import type { HourlyPrice } from "../domain/types.js";

export interface PriceProviderRequest {
  month: string;
  from: string;
  to: string;
}

export interface PriceProviderResult {
  prices: HourlyPrice[];
  assumptions: string[];
  dataSources: string[];
}

export interface PriceProvider {
  getMonthlyPrices(request: PriceProviderRequest): Promise<PriceProviderResult>;
}
