import { currentCleverMonth, monthRangeUtc } from "../dist/src/domain/month.js";
import { estimateMonthlyReimbursement } from "../dist/src/domain/reimbursement-estimator.js";
import { StromligningPriceProvider } from "../dist/src/providers/stromligning.js";

const args = parseArgs(process.argv.slice(2));
const month = args.month ?? currentCleverMonth();
const priceAreas = [...new Set((args.priceAreas ?? "DK1,DK2")
  .split(",")
  .map((area) => area.trim().toUpperCase())
  .filter(Boolean))];

const provider = new StromligningPriceProvider({
  fetch,
  priceAreas,
  apiKey: process.env.STROMLIGNING_API_KEY
});

const range = monthRangeUtc(month);
const providerResult = await provider.getMonthlyPrices(range);
const estimate = estimateMonthlyReimbursement({
  month,
  generatedAt: new Date().toISOString(),
  prices: providerResult.prices,
  assumptions: providerResult.assumptions
});

const result = {
  estimate: {
    ...estimate,
    energySurcharge: priceAreas.length === 2 && priceAreas.includes("DK1") && priceAreas.includes("DK2")
      ? estimate.energySurcharge
      : null,
    dataSources: providerResult.dataSources
  }
};

if (args.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Month: ${estimate.month}`);
  if (estimate.rateBreakdown) {
    console.log(`Estimated spot component: ${formatDkk(estimate.rateBreakdown.spotPriceDkkPerKwh)} kr/kWh`);
    console.log(
      `Total excluding electricity tax refund: ${formatDkk(
        estimate.rateBreakdown.totalExcludingElectricityTaxRefundDkkPerKwh
      )} kr/kWh`
    );
    console.log(
      `Total including electricity tax refund: ${formatDkk(
        estimate.rateBreakdown.totalIncludingElectricityTaxRefundDkkPerKwh
      )} kr/kWh`
    );
  } else {
    console.log("Reimbursement unavailable outside reimbursement windows.");
  }
  console.log(`Confidence: ${estimate.confidence}`);
  console.log(
    `Included hours: ${estimate.includedHours.total}/${estimate.includedHours.expected} (${Math.round(
      estimate.includedHours.coverageRatio * 100
    )}%)`
  );
  console.log(`Actual hours: ${estimate.includedHours.actual}`);
  console.log(`Forecast hours: ${estimate.includedHours.forecast}`);
  const surcharge = result.estimate.energySurcharge;
  if (surcharge) {
    console.log(`Estimated energy surcharge: ${formatDkk(surcharge.estimatedRateDkkPerKwh)} kr/kWh`);
    console.log(`Surcharge confidence: ${surcharge.confidence}; hours: ${surcharge.hours.total}/${surcharge.hours.expected}`);
  }
  console.log(`Price areas: ${priceAreas.join(", ")}`);
  console.log("");
  console.log("Scope: excludes subscriptions, fixed fees, customer-specific kWh usage, and customer-specific tariff handling.");
  console.log(`Source: ${providerResult.dataSources.join(", ")}`);
}

function parseArgs(values) {
  const parsed = {};

  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];

    if (value === "--json") {
      parsed.json = true;
      continue;
    }

    if (value === "--month") {
      parsed.month = values[index + 1];
      index += 1;
      continue;
    }

    if (value === "--price-areas") {
      parsed.priceAreas = values[index + 1];
      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${value}`);
  }

  return parsed;
}

function formatDkk(value) {
  return new Intl.NumberFormat("da-DK", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4
  }).format(value);
}
