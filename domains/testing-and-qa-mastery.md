---
name: testing-and-qa-mastery
description: "Deep QA engineering reference: Testcontainers vs mocking, consumer-driven contract testing (Pact), property-based & fuzz testing, Playwright E2E + visual/a11y/slow-3G testing, mutation testing, and flaky test quarantine."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-qa-engineer, test-driven-development, verify-before-done]
---

# Testing & QA Automation Mastery

Mocks lie when SQL queries, serialization, auth middleware, or network headers change. Build a test suite that catches **real production failure modes** fast and refuses to tolerate flakiness.

## 1. Real Dependencies vs Mocks Rule

| Boundary | Test Double Strategy | Why |
|---|---|---|
| **Domain Logic / Calculations** | Pure unit tests, zero mocks | Instant (<1ms), deterministic |
| **PostgreSQL / Redis / Migrations** | **Real ephemeral DB** (Docker / Testcontainers / isolated test schema rolled back per test) | Mocks miss constraint violations, `NULL` semantics, locks, and broken SQL syntax |
| **Internal Services / Microservices** | Consumer-driven **Contract Tests** (`Pact` / OpenAPI schema validation) | Catches breaking field renames without spinning up 15 services |
| **Third-Party APIs (Stripe/Email/LLM)** | Local HTTP mock server (`MSW` / `nock` / `WireMock`) recorded from real responses + fault injection (`500`, `429`, timeout) | Deterministic, tests retry/circuit-breaker paths safely |
| **Critical User Journeys** | **Playwright** against full running app | Verifies auth cookies, routing, hydration, CORS, and real browser DOM |

## 2. High-Signal Testing Techniques Often Skipped

- **Negative & Authorization Matrix Tests**: Every protected endpoint MUST have a test proving User B receives `403`/`404` when reading/updating/deleting User A's resource (automated BOLA check).
- **Concurrency & Idempotency Tests**: Fire `Promise.all([checkout(), checkout()])` in tests for inventory deduction or `Idempotency-Key` endpoints to prove DB locks prevent double-charges.
- **Property-Based & Fuzz Testing** (`fast-check`, `hypothesis`): Generate thousands of random Unicode, empty, negative, boundary, and malformed inputs against parsers, validators, and pricing math.
- **Browser Edge Cases (Playwright)**: Test offline mode (`context.setOffline(true)`), slow 3G throttling, expired token refresh mid-action, mobile viewport (`375px`), and automated WCAG checks (`@axe-core/playwright`).
- **Mutation Testing** (`Stryker`, `mutmut`): Periodically mutate operators (`===` → `!==`, `>` → `>=`) on critical modules to expose "100% coverage with zero real assertions."

## 3. Flaky Test Zero-Tolerance Policy

- Never silence flaky tests with blind `retries: 5` in CI — a test that passes on retry #3 hides race conditions.
- Isolate test state (unique IDs/schemas per worker, deterministic seeded clocks `vi.useFakeTimers()`, clean `afterEach` teardown, explicit network/locator waits instead of `sleep(1000)`).
- Quarantine genuine flakes into a tracked ticket with a 48-hour SLA to fix or delete.
