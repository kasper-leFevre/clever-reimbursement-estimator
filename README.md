Clever Reimbursement Estimator

Open-source estimation engine for Clever’s monthly reimbursement rate.

Purpose

This project estimates Clever’s monthly reimbursement rate before Clever publishes the official value.

The estimator is based on:

* Clever’s published reimbursement methodology
* Public electricity market data
* Historical observations
* Forecasted future prices

This project is not affiliated with Clever.

Project Status

Early development.

The calculation methodology is still being researched and validated.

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

* Estimate current month’s reimbursement rate

Long-term:

* Historical archive
* Home Assistant integration
* ROI calculations
* Clever plan recommendations

Disclaimer

All estimates are unofficial.

Only Clever can publish official reimbursement rates.
