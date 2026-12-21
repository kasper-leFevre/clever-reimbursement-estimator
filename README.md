Clever Reimbursement Spot Price Estimator

Open-source estimation engine for the spot-price component of Clever’s monthly
reimbursement rate.

Purpose

This project estimates the national spot-price component of Clever’s monthly
reimbursement rate before Clever publishes the official value.

The estimator is based on:

* Clever’s published reimbursement methodology
* Public electricity market data
* Historical observations
* Forecasted future prices

This project is not affiliated with Clever.

Project Status

Early development.

The calculation methodology is still being researched and validated.

Current implementation:

* Calculates an estimated national reimbursement spot price from supplied hourly
  national spot prices
* Calculates total reimbursement rates with and without electricity tax refund
  from configured tariff, system tariff, VAT, and refund components
* Applies Clever's documented reimbursement time windows in Danish local time
* Separates actual and forecast prices
* Returns a confidence level based on actual hours as a share of the entire expected month
* Estimates the national energy surcharge using all available monthly spot-price hours (including VAT) above 0.89 DKK/kWh, floored at zero
* Reports actual, forecast, missing and expected hours separately for energy surcharge
* Returns included-hour coverage for the selected month
* Can fetch real prices and forecasts from Strømligning

Not implemented yet:

* Historical Clever rate validation

Architecture

This repository contains:

* Calculation engine
* Forecast engine
* Public API application code
* Cloudflare Worker runtime code for the estimator API
* Historical validation logic

This repository does not contain:

* Home Assistant code
* Terraform
* Cloudflare resource configuration
* Deployment infrastructure code

Related Repositories

Home Assistant Integration

home-assistant-clever-reimbursement

Infrastructure

clever-reimbursement-infra

Documentation

Shared platform documentation lives in:

EV-Plan-Advisor

See:

* EV-Plan-Advisor/PROJECT_CONTEXT.md
* EV-Plan-Advisor/ARCHITECTURE.md
* EV-Plan-Advisor/ROADMAP.md
* EV-Plan-Advisor/DECISIONS.md

Estimator-specific documentation lives in this repository:

* docs/CALCULATION_RULES.md
* docs/OPEN_QUESTIONS.md

Additional estimator-specific docs may be added later as the implementation
structure is built.

Goals

Short-term:

* Estimate current month’s reimbursement spot-price component

Long-term:

* Historical archive
* Home Assistant integration
* ROI calculations
* Clever plan recommendations

Disclaimer

All estimates are unofficial.

Only Clever can publish official reimbursement rates.

The current implementation estimates rates per kWh. It does not calculate
personal charging reimbursement amounts and does not include subscriptions,
fixed fees, customer-specific kWh usage, or customer-specific tariff handling.

API

Health check:

GET /health

Current month estimate using real data:

GET /estimate/current

Query parameters:

* month: Optional month in YYYY-MM format. Defaults to the current Danish calendar month.
* priceAreas: Optional comma-separated price areas. Defaults to DK1,DK2.
* netTariffDkkPerKwh: Optional net tariff component. Defaults to 0.112.
* systemTariffDkkPerKwh: Optional system tariff component. Defaults to 0.115.
* vatRate: Optional VAT rate. Defaults to 0.25.
* electricityTaxRefundDkkPerKwh: Optional electricity tax refund component.
  Defaults to 0.004.

Example:

GET /estimate/current?month=2026-06

Local Test

Install dependencies:

```sh
npm install
```

Run a local estimate for the current Danish month:

```sh
npm run estimate:current
```

Run a local estimate for a specific month:

```sh
npm run estimate:current -- --month 2026-06
```

Return JSON:

```sh
npm run estimate:current -- --month 2026-06 --json
```

Estimate:

POST /estimate

Example request:

```json
{
  "month": "2026-06",
  "generatedAt": "2026-06-18T10:00:00.000Z",
  "prices": [
    {
      "timestamp": "2026-06-01T00:00:00.000Z",
      "dkkPerKwh": 1.1,
      "kind": "actual"
    },
    {
      "timestamp": "2026-06-01T01:00:00.000Z",
      "dkkPerKwh": 1.2,
      "kind": "actual"
    },
    {
      "timestamp": "2026-06-01T11:00:00.000Z",
      "dkkPerKwh": 1.4,
      "kind": "forecast"
    }
  ]
}
```

Energy surcharge

The additive `estimate.energySurcharge` object is returned by both estimation
endpoints. Its estimate uses all available prices, not reimbursement windows.
It is unofficial and incomplete when `hours.missing` is nonzero. No missing
hours are invented. The current-price endpoint returns `null` for this object
if the selected price areas are not exactly DK1 and DK2.
The POST endpoint assumes its supplied prices are national spot prices before VAT.

When valid monthly prices exist only outside reimbursement windows,
`estimatedRateDkkPerKwh` and `rateBreakdown` are null. The surcharge remains
available for national prices. Clients should check for null before reading rates.

See [calculation rules](docs/CALCULATION_RULES.md).

Data Sources

Strømligning

The real-data endpoint currently uses:

* /api/prices
* forecast=true
* priceArea=DK1 and DK2
* details.electricity.value as the spot-price component

The estimator fetches raw Strømligning price records and aggregates any
15-minute records into hourly averages before applying Clever's included-hour
windows in Europe/Copenhagen local time.

The estimator creates a temporary national price by equally weighting DK1 and
DK2. This is an explicit assumption until Clever's national weighting methodology
has been verified.

It intentionally does not use Strømligning's total price fields, because those
may include tariffs, taxes, VAT, or other components outside the current
spot-price scope.

Strømligning license and attribution:

Data provided by Strømligning. https://stromligning.dk

The Strømligning API is documented at:

https://stromligning.dk/api/docs/

Energi Data Service

Energi Data Service remains a candidate for observed historical spot prices.
It has not been wired into the first real-data implementation because the
estimator needs forecast values as well as observed values.

Example response:

```json
{
  "estimate": {
    "month": "2026-06",
    "generatedAt": "2026-06-18T10:00:00.000Z",
    "estimatedRateDkkPerKwh": 1.2333,
    "rateBreakdown": {
      "spotPriceDkkPerKwh": 1.2333,
      "netTariffDkkPerKwh": 0.112,
      "systemTariffDkkPerKwh": 0.115,
      "subtotalBeforeVatDkkPerKwh": 1.4603,
      "vatRate": 0.25,
      "vatDkkPerKwh": 0.3651,
      "totalExcludingElectricityTaxRefundDkkPerKwh": 1.8254,
      "electricityTaxRefundDkkPerKwh": 0.004,
      "totalIncludingElectricityTaxRefundDkkPerKwh": 1.8294
    },
    "energySurcharge": {
      "averageSpotPriceDkkPerKwh": 1.2333,
      "averageSpotPriceIncludingVatDkkPerKwh": 1.5417,
      "thresholdDkkPerKwh": 0.89,
      "estimatedRateDkkPerKwh": 0.6517,
      "confidence": "low",
      "hours": {
        "total": 3,
        "expected": 720,
        "coverageRatio": 0.004,
        "actual": 2,
        "forecast": 1,
        "missing": 717
      }
    },
    "confidence": "low",
    "includedHours": {
      "total": 3,
      "expected": 360,
      "coverageRatio": 0.008,
      "actual": 2,
      "forecast": 1
    },
    "assumptions": []
  }
}
```
