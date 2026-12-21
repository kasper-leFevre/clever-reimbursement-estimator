Clever Reimbursement Estimator - Calculation Rules

Purpose

This document defines the calculation methodology used by the Clever Reimbursement Estimator project.

The current goal is to estimate the spot-price component of Clever’s monthly
reimbursement rate as accurately as possible before Clever publishes the official
reimbursement rate.

The calculation methodology must remain:

* Transparent
* Deterministic
* Auditable
* Open Source

Any assumptions, approximations, or deviations from Clever’s official calculation method must be documented.

⸻

Important Disclaimer

This project is not affiliated with Clever.

All estimates produced by this project are unofficial.

Only Clever can publish the official reimbursement rate.

This estimator estimates the spot-price component and derives the full
reimbursement rate using configurable components. It also estimates the
separate energy surcharge rate.

The purpose of this project is to provide the best possible estimate based on publicly available information and observed historical behaviour.

⸻

Known Clever Rules

Based on Clever’s public documentation:

https://clever.dk/satser-tillaeg-og-priser/tilbagebetaling/

Clever calculates a single reimbursement rate that applies nationally.

The reimbursement rate is not customer-specific.

The reimbursement rate is not based on DK1 or DK2 prices.

The reimbursement rate is not based on where a customer lives.

The reimbursement rate is not based on when an individual customer charges.

The reimbursement rate is calculated using national averages.

Based on Clever's public page, the full reimbursement rate includes multiple
components:

* Nord Pool electricity purchase price
* Average net tariff C rates
* Energinet system tariff
* VAT
* Electricity tax refund rate

The implementation estimates the Nord Pool/spot-price component and derives total
rates from configured net tariff, system tariff, VAT, and electricity tax refund
components.

⸻

Time Windows Included

All time windows are interpreted in Danish local time:

Europe/Copenhagen

This includes daylight saving time.

All Months

The following hours are always included:

00:00 - 06:00

Included hours:

00
01
02
03
04
05

Total:

6 hours per day

⸻

Summer Period

Additional hours are included during:

April
May
June
July
August
September

Additional included hours:

11:00 - 17:00

Included hours:

11
12
13
14
15
16

Total:

6 additional hours per day

⸻

Effective Daily Windows

October through March

Included hours:

00
01
02
03
04
05

Total:

6 hours/day

⸻

April through September

Included hours:

00
01
02
03
04
05
11
12
13
14
15
16

Total:

12 hours/day

⸻

National Price Principle

A critical assumption of this project:

The reimbursement spot-price estimate is a national average.

The project should therefore calculate a national average using Clever’s
published time windows.

The project must NOT:

* Produce a DK1 reimbursement rate
* Produce a DK2 reimbursement rate
* Produce user-specific reimbursement rates

The reimbursement spot-price estimate represents a single national value.

⸻

Calculation Inputs

Spot Prices

Primary input:

Hourly spot prices.

Potential sources:

* Nord Pool
* Energi Data Service
* Other public market data sources

⸻

Full Rate Components

The full Clever reimbursement rate includes more than raw spot prices.

Potential components:

* Spot price
* Grid tariffs
* System tariffs
* Public service components
* VAT
* Electricity tax adjustments
* Electricity tax reimbursement

The default component values are based on Clevers published June 2026
calculation:

* Net tariff: 0.112 DKK/kWh
* System tariff: 0.115 DKK/kWh
* VAT: 25%
* Electricity tax refund: 0.004 DKK/kWh

These values must be configurable because they can change over time.

⸻

Current Estimation Strategy

Past Hours

For hours that have already occurred:

Use actual market data.

Example:

June 1 00:00
June 1 01:00
...
Current hour

Use observed values only.

⸻

Future Hours

For hours that have not yet occurred:

Use forecast values.

Possible sources:

* Nord Pool forecasts
* Public forecasts
* Statistical forecasts
* Historical patterns

⸻

Monthly Estimate Formula

Conceptually:

Estimated Monthly Spot-Price Component
=
Average(
  Actual Included Hours
  +
  Forecast Included Hours
)

Only hours matching Clever’s published time windows may be included.

No other hours may be considered for reimbursement.

Total Rate Formula

Subtotal Before VAT
=
Estimated Monthly Spot-Price Component
+
Net Tariff
+
System Tariff

VAT
=
Subtotal Before VAT
*
VAT Rate

Total Excluding Electricity Tax Refund
=
Subtotal Before VAT
+
VAT

Total Including Electricity Tax Refund
=
Total Excluding Electricity Tax Refund
+
Electricity Tax Refund

⸻

Energy Surcharge

Clever describes its surcharge separately from reimbursement:
https://clever.dk/satser-tillaeg-og-priser/energitillaeg/
https://clever.dk/hjaelp/faq/tillaeg-og-satser/generelt/hvorfor-er-grundsatsen-for-energitillaegget-0-89-krkwh/

The rate is max(0, mean national spot price * (1 + VAT rate) - 0.89 DKK/kWh).
Use all hours of the Danish calendar month, not only reimbursement hours.
The threshold includes VAT. No grid tariffs, system tariffs, electricity tax,
or tax refund enter the surcharge formula.

Use the same provisional equal weighting of DK1 and DK2; exact national weighting
and official rounding are not verified. Only use hours present in all chosen
areas and exclude incomplete known quarter-hour groups. A single unlabelled
record on the full hour is treated as hourly data. Partial-month estimates use
available actual and forecast hours. Missing hours are not imputed. The response
reports how much of the month is missing so the estimate is not confused with
a final or statistically calibrated full-month prediction.

Clever applies the official rate to customer-specific home and network charging
energy; the estimator returns only the rate, never customer data or amount.

⸻

Confidence Model

For both estimates, confidence is based on actual hours divided by the entire
expected monthly hours (reimbursement windows or all hours, respectively).
Low: below 35%; medium: 35% to below 75%; high: at least 75%.
Expected hours follow Danish local calendar boundaries, including DST.
Coverage is (actual + forecast) / expected. The labels are heuristics, not
calibrated probabilities or error bounds.

⸻

Historical Validation

Every month the project should compare:

Estimated Spot-Price Component
vs
Official Clever spot-price component where available, or published rate with
component breakdown

Metrics:

* Absolute Difference
* Percentage Difference
* Mean Error
* Historical Accuracy

⸻

Future Enhancements

Phase 1

Basic estimate.

⸻

Phase 2

Forecast improvements.

⸻

Phase 3

Historical backtesting.

⸻

Phase 4

Machine-learning-assisted forecasting.

Only if historical evidence demonstrates improved accuracy.

⸻

Non-Goals

The estimator will not:

* Estimate individual customer reimbursements
* Estimate actual charging reimbursements
* Predict customer savings
* Recommend charging schedules

Those capabilities belong in future projects built on top of this estimator.

⸻

Source of Truth

If this document conflicts with code:

The code is wrong.

Update the implementation to match this document.

All calculation logic must remain aligned with this specification.
