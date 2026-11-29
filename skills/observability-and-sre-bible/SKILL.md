---
name: observability-and-sre-bible
description: "Deep production observability and SRE guide: OpenTelemetry distributed tracing, structured logging hygiene, RED/USE metric cardinality rules, SLO error-budget burn alerts, runbooks, and incident execution."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-devops-sre, production-readiness, error-discipline]
---

# Observability & SRE Bible

When production breaks at 3 AM, observability determines whether mitigation takes **2 minutes or 4 hours**. Instrument systems intentionally so every request leaves an unambiguous, searchable trail without exploding billing or leaking secrets.

## 1. Structured Logging Rules

- **JSON Only in Production**: Emit machine-parsable JSON lines to `stdout` (`pino`, `structlog`, `zap`). Never use unstructured `console.log("Error:", err)`.
- **Mandatory Correlation Context**: Inject `x-correlation-id` (or W3C `traceparent`) at the API gateway/ingress, store in async context (`AsyncLocalStorage`), and attach to every log line, DB comment, and outbound HTTP header.
- **Strict Redaction Allowlist**: Automatically redact `authorization`, `cookie`, `password`, `token`, `secret`, credit card numbers, and raw PII fields before serialization.
- **Log Levels With Discipline**: `error` = unexpected failure needing human attention/bug fix; `warn` = degraded/retried condition; `info` = key lifecycle transitions; `debug` = disabled in prod or dynamically sampled.

## 2. Metrics & Cardinality Traps

| Signal | Use | Cardinality Danger (CRITICAL!) |
|---|---|---|
| **RED Metrics** (Rate, Errors, Duration histograms) | Every HTTP/RPC/queue service boundary | **NEVER put unbounded values (`user_id`, `order_id`, `raw URL /orders/1234`) in metric labels!** Use normalized route templates (`/orders/:id`). High cardinality crashes Prometheus/OOMs telemetry bills. |
| **USE Metrics** (Utilization, Saturation, Errors) | DB connection pools, CPU, memory, queues, disk | Monitor **pool wait time** and **queue depth** — CPU alone misses DB lock pileups. |

## 3. Distributed Tracing (OpenTelemetry)

- Instrument HTTP ingress/egress, SQL queries, Redis, and async queue producers/consumers (`trace_id` propagated inside message headers!).
- Use **tail-based sampling** (keep 100% of errors & slow tail traces > `P95`, sample 1–5% of fast healthy traffic) so debugging never misses rare failures while storage stays cheap.

## 4. SLOs, Alerting & Runbooks

- **Alert on User Symptoms & Burn Rate**, NOT noisy transient CPU spikes. Page on-call ONLY when an alert is urgent, actionable, and threatens the SLO error budget.
- **Every Pageable Alert Links Directly to a Runbook**:
  - What the alert means in plain English
  - Exact dashboard & log queries to confirm blast radius
  - Safe immediate mitigation commands (rollback, kill-switch flag, scale pool, drain bad queue message)
  - Escalation owner
