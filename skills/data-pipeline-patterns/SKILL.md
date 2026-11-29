---
name: data-pipeline-patterns
description: "Reference for modern data pipelines: batch/streaming patterns, Change Data Capture (CDC), schema evolution & registries, Write-Audit-Publish, Dead Letter Queues, late-arriving data watermarks, idempotent backfills, and metrics governance."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-data-engineer, senior-database-engineer]
---

# Data Pipeline Patterns Reference

Silent data corruption in analytics, billing, or ML training datasets destroys business trust far faster than downtime. Build every pipeline to be **reproducible, schema-contracted, idempotent on replay, and audited before publish**.

## 1. Ingestion & Sync Patterns

| Pattern | Mechanism | Best For | Key Hazard |
|---|---|---|---|
| **Log-Based CDC** (Debezium + Kafka) | Reads DB WAL/binlog stream | Near real-time operational replicas without polling DB | Schema evolution & initial snapshot locking |
| **Incremental Watermark Pull** | `WHERE updated_at > :last_cursor` | Low-to-medium SaaS/SQL tables | Missed edits if `updated_at` isn't atomic or lacks tie-breaker `(updated_at, id)` |
| **Immutable Event Stream** | Append-only domain events | Clickstreams, telemetry, audit ledgers | Out-of-order delivery, duplicate events (require `event_id` dedupe) |
| **Full Snapshot Swap** | Extract entire small table → atomic swap | Small dimensions (<1M rows) lacking reliable `updated_at` | Expensive if abused on large fact tables |

## 2. Reliability & Quality Patterns

- **Write-Audit-Publish (WAP)**: Stage transformed rows into `table__staging` (or isolated branch/partition), run automated uniqueness, not-null, volume-bounds, and metric-reconciliation assertions, and ONLY promote to production views/tables if all gates pass.
- **Schema Registry & Compatibility**: Enforce `BACKWARD` or `FULL` compatibility on Kafka/Avro/Protobuf events — add optional/defaulted fields only; never rename or repurpose existing columns silently.
- **Dead Letter Queue (DLQ) + Quarantine**: When a malformed event/row violates schema, route it to a DLQ/quarantine table with `raw_payload`, `error_reason`, and `source_offset` so pipelines never crash indefinitely OR drop data silently.
- **Idempotent Backfills**: Parameterize runs by `(logical_date / partition_key)` and execute partition-overwrite or deterministic `MERGE` so re-running historical date ranges is 100% safe.
- **Late-Arriving Events**: Use event-time windowing (`event_ts`) + lookback reprocessing windows (e.g., 3–7 days trailing) rather than processing-time (`ingested_at`).

## 3. Semantic Layer & Metric Consistency

- Define core business metrics (`ARR`, `DAU`, `net_revenue`, `conversion_rate`) ONCE in code (dbt Semantic Layer / versioned SQL views) rather than letting 5 BI dashboards invent 5 conflicting SQL definitions.
- Guard ML feature joins with strict **as-of / point-in-time joins** (`feature_ts <= label_ts`) to prevent future target leakage.
