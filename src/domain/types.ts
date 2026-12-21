export type ConfidenceLevel = "low" | "medium" | "high";

export type PriceKind = "actual" | "forecast";

export interface HourlyPrice {
  /**
   * ISO-8601 timestamp for the beginning of the priced hour.
   */
  timestamp: string;
  /**
   * National price in DKK/kWh for the hour.
   */
  dkkPerKwh: number;
  kind: PriceKind;
}

export interface IncludedHour {
  timestamp: string;
  hour: number;
  month: number;
  dkkPerKwh: number;
  kind: PriceKind;
}

export interface EstimateInput {
  month: string;
  generatedAt?: string;
  prices: HourlyPrice[];
  rateComponents?: Partial<RateComponentInput>;
  assumptions?: string[];
}

export interface RateComponentInput {
  netTariffDkkPerKwh: number;
  systemTariffDkkPerKwh: number;
  vatRate: number;
  electricityTaxRefundDkkPerKwh: number;
}

export interface RateBreakdown {
  spotPriceDkkPerKwh: number;
  netTariffDkkPerKwh: number;
  systemTariffDkkPerKwh: number;
  subtotalBeforeVatDkkPerKwh: number;
  vatRate: number;
  vatDkkPerKwh: number;
  totalExcludingElectricityTaxRefundDkkPerKwh: number;
  electricityTaxRefundDkkPerKwh: number;
  totalIncludingElectricityTaxRefundDkkPerKwh: number;
}

export interface EnergySurchargeEstimate {
  averageSpotPriceDkkPerKwh: number;
  averageSpotPriceIncludingVatDkkPerKwh: number;
  thresholdDkkPerKwh: number;
  estimatedRateDkkPerKwh: number;
  confidence: ConfidenceLevel;
  hours: {
    total: number;
    expected: number;
    coverageRatio: number;
    actual: number;
    forecast: number;
    missing: number;
  };
}

export interface ReimbursementEstimate {
  month: string;
  generatedAt: string;
  /**
   * Backwards-compatible alias for rateBreakdown.spotPriceDkkPerKwh.
   */
  estimatedRateDkkPerKwh: number | null;
  rateBreakdown: RateBreakdown | null;
  energySurcharge: EnergySurchargeEstimate;
  confidence: ConfidenceLevel;
  includedHours: {
    total: number;
    expected: number;
    coverageRatio: number;
    actual: number;
    forecast: number;
  };
  assumptions: string[];
  dataSources?: string[];
}
