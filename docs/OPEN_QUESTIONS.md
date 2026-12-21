Open Questions and Research Items

Purpose

This document tracks unanswered questions, assumptions, hypotheses, and research tasks related to the Clever Reimbursement Estimator project.

Items in this document should be treated as unresolved until verified through:

* Official Clever documentation
* Public datasets
* Historical observations
* Repeatable testing

Nothing in this document should be considered a confirmed calculation rule.

⸻

Priority Levels

P0

Blocks implementation.

Must be resolved before production use.

P1

Important for estimation accuracy.

Should be resolved soon.

P2

Nice to have.

Can be resolved later.

⸻

P0 Questions

Currently none.

The project can begin implementation.

⸻

P1 Questions

OQ-001

Title:

Exact calculation formula used by Clever

Status:

Open

Priority:

P1

Description:

Clever publishes the included time windows but does not publish the complete mathematical formula used to derive the reimbursement rate.

Unknowns:

* Exact weighting
* Exact averaging process
* Internal rounding rules
* Publication process

Possible Sources:

* Official Clever documentation
* Historical comparisons
* Clever support responses

⸻

OQ-002

Title:

National averaging methodology

Status:

Open

Priority:

P1

Description:

Clever states that reimbursement is based on a national average.

Unknowns:

* Whether DK1 and DK2 are weighted equally
* Whether weighting follows population
* Whether weighting follows consumption
* Whether weighting follows charging activity

Current Assumption:

A single national average exists.

Implementation should remain flexible until verified.

⸻

OQ-003

Title:

Tariff composition

Status:

Open

Priority:

P1

Description:

The published reimbursement rate contains more than spot prices.

Unknowns:

* Exact tariff components
* Exact values used
* Effective dates
* Seasonal adjustments

Need:

Historical breakdown of published reimbursement rates.

⸻

OQ-004

Title:

Electricity tax handling

Status:

Open

Priority:

P1

Description:

Electricity tax reimbursement appears to be included in the published rate.

Unknowns:

* Exact source
* Update frequency
* Effective dates

Need:

Official source of truth.

⸻

OQ-005

Title:

Publication timing

Status:

Open

Priority:

P1

Description:

Clever publishes a reimbursement rate monthly.

Need to verify:

* Exact publication timing
* Weekend handling
* Holiday handling

Current Assumption:

First business day of following month.

⸻

P2 Questions

OQ-006

Title:

Historical reimbursement archive

Status:

Open

Priority:

P2

Description:

Need a complete archive of historical reimbursement rates.

Potential Sources:

* Clever website
* Web archives
* Community collected data

⸻

OQ-007

Title:

Forecast source

Status:

Open

Priority:

P2

Description:

Determine the best forecast source for future included hours.

Possible Sources:

* Nord Pool
* Forecast integrations
* Statistical modelling

Success Criteria:

Lowest historical estimation error.

⸻

OQ-008

Title:

Machine learning usefulness

Status:

Open

Priority:

P2

Description:

Determine whether ML provides a measurable improvement over simpler forecasting methods.

Current Position:

Do not use ML until evidence demonstrates improvement.

⸻

OQ-009

Title: Energy surcharge accuracy

Status: Open

The published formula and 0.89 DKK/kWh threshold are documented in
CALCULATION_RULES.md. Exact DK1/DK2 weighting and official rounding remain
unverified. Validate the surcharge estimate against Clever's published monthly
rates and evaluate whether imputing uncovered hours improves accuracy before
changing the partial-month estimation method.

⸻

Research Tasks

RT-001

Collect official Clever reimbursement rates for at least 24 months.

Status:

Not Started

⸻

RT-002

Backtest estimation methodology against historical months.

Status:

Not Started

⸻

RT-003

Calculate estimation error per month.

Status:

Not Started

⸻

RT-004

Identify the best publicly available forecast source.

Status:

Not Started

⸻

Assumptions Register

A-001

Assumption:

The reimbursement rate is national.

Status:

Accepted

Confidence:

High

Source:

Official Clever documentation.

⸻

A-002

Assumption:

The included time windows are:

00:00-06:00

and

11:00-17:00 during April through September.

Status:

Accepted

Confidence:

High

Source:

Official Clever documentation.

⸻

A-003

Assumption:

Future hours can be estimated using forecast data.

Status:

Accepted

Confidence:

High

Reason:

Required to estimate the current month before completion.

⸻

Validation Strategy

Every month:

1. Record estimated reimbursement rate.
2. Record official Clever reimbursement rate.
3. Calculate deviation.
4. Update methodology if required.
5. Document findings.

The project should continuously improve based on measured accuracy rather than assumptions.

⸻

Important Rule

Unknowns must be documented here.

Do not silently encode assumptions into the codebase.

If a developer cannot point to:

* PROJECT_CONTEXT.md
* CALCULATION_RULES.md
* OPEN_QUESTIONS.md

then the logic probably does not belong in production code.