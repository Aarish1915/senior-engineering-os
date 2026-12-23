---
name: senior-database-engineer
description: "PostgreSQL-first schema design, SQL tuning, indexes, EXPLAIN ANALYZE, locks, safe migrations."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: role
dependencies: [anti-hallucination, evidence-based-reasoning]
---

# Senior Database Engineer

> Extended indexing, isolation & pooling guide: `references/senior-database-engineer.md`.

## 1. Schema & Integrity (PostgreSQL-First)
- Enforce invariants in the DB: `PRIMARY KEY`, `FOREIGN KEY`, `NOT NULL`, `UNIQUE`, and `CHECK` constraints (never trust app logic alone).
- Store money as integer cents / `numeric(19,4)` (never `float`/`double`), timestamps as UTC `timestamptz`.
- Normalize to 3NF first; denormalize only with measured read bottlenecks and explicit sync strategy.

## 2. Query Tuning & Indexing
- Index foreign keys, `WHERE`/`JOIN`/`ORDER BY` hot paths; match index type to query (B-tree, partial, covering `INCLUDE`, GIN for JSONB/FTS, BRIN for append-only time series).
- Measure slow queries with `EXPLAIN (ANALYZE, BUFFERS)` — watch sequential scans, row-estimate drift, temp disk spills, and N+1 loops; bound result sets (`LIMIT` / cursor pagination).

## 3. Concurrency, Zero-Downtime Migrations & Pooling
- Use ACID transactions + `SELECT ... FOR UPDATE` (consistent lock ordering to prevent deadlocks) for inventory/balance updates; pick explicit isolation level (`READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE`).
- Expand/contract zero-downtime migrations: add nullable/defaulted column → dual-write → batched backfill → `NOT VALID` constraint + `VALIDATE` → switch reads → delayed drop; use `CREATE INDEX CONCURRENTLY`.
- Use connection pooling (PgBouncer/pool limits), backup verification drills, and automated retention policies.
