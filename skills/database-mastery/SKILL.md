---
name: database-mastery
description: "Deep technical reference for database engineering: normalization, constraints, indexing (B-tree/GIN/BRIN/partial/covering), EXPLAIN ANALYZE reading, isolation levels and concurrency anomalies, locking, partitioning, replication, and zero-downtime migrations."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-database-engineer, migration-protocol]
---

# Database Mastery (PostgreSQL-First Reference)

Application bugs can be patched in seconds; corrupted database state takes days of forensic recovery. Put integrity invariants in the database engine first, measure query plans before indexing, and treat migrations as production surgery.

## 1. Schema & Integrity Discipline

| Rule | Bad Practice | Production Standard |
|---|---|---|
| **Money & Rates** | `FLOAT` / `DOUBLE` (IEEE-754 rounding bugs) | Integer minor units (`BIGINT` cents) or exact `NUMERIC(19,4)` + `currency CHAR(3)` |
| **Timestamps** | Local `TIMESTAMP` / string dates | `TIMESTAMPTZ` (UTC always); convert timezone only at presentation boundary |
| **Primary Keys** | Random UUIDv4 on massive B-tree tables (index fragmentation) | `UUIDv7` / `ULID` (time-ordered) or `BIGINT GENERATED ALWAYS AS IDENTITY` |
| **Invariants** | App-level `if (!exists) insert` | `UNIQUE`, `CHECK`, `FOREIGN KEY`, `NOT NULL`, exclusion constraints (`EXCLUDE USING gist`) |
| **Audit / Ledgers** | Mutating `balance` without history | Append-only ledger entries + balance derived or updated inside `SELECT ... FOR UPDATE` tx |

## 2. Indexing Rules & Query Plans

- **Composite Index Order (ESR Rule)**: **E**quality columns first → **S**ort columns → **R**ange columns (or Equality → Range depending on selectivity; verify with `EXPLAIN`).
- **Covering Indexes (`INCLUDE`)**: Add read-only payload columns via `INCLUDE (...)` to enable fast `Index Only Scan` without bloating the B-tree search keys.
- **Partial Indexes**: `CREATE INDEX idx_active_jobs ON jobs(run_at) WHERE status = 'queued';` — drastically smaller and faster than full-table indexes.
- **When Indexes Fail**: Functions on indexed columns (`LOWER(email)` without expression index), implicit type casts (`int_col = '123'`), leading wildcards (`LIKE '%foo'`), or `OR` across unindexed columns.
- **Diagnose with Buffers**: Always run `EXPLAIN (ANALYZE, BUFFERS)` on realistic row counts; inspect `actual rows` vs `planned rows` (run `ANALYZE` if skewed) and `shared read` vs `hit` buffers.

## 3. Isolation Levels & Concurrency Anomalies

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom / Write Skew | When to Use |
|---|---|---|---|---|
| **Read Committed** (Postgres default) | No | Possible | Possible | Standard CRUD with explicit `FOR UPDATE` on contended rows |
| **Repeatable Read** (Snapshot) | No | No | Write skew possible | Reports needing a consistent point-in-time snapshot |
| **Serializable** | No | No | Prevented (may abort) | Complex multi-row invariants; wrap caller in retry loop on SQLSTATE `40001` |

**Locking Hygiene**:
- Keep transactions tiny: **zero HTTP calls** inside open DB transactions.
- Acquire locks in a **deterministic global order** (e.g., sort `account_id` ascending before `SELECT ... FOR UPDATE`) to prevent deadlocks.
- Always set `lock_timeout` and `statement_timeout` on migrations and interactive queries.

## 4. Zero-Downtime Migrations (Expand/Contract)

1. `CREATE INDEX CONCURRENTLY` (never block writes on large tables).
2. Renaming/changing a column safely: **Add new nullable column → deploy dual-write app → batch backfill (`LIMIT 1000` loops) → validate `NOT NULL` using `NOT VALID` constraint + `VALIDATE CONSTRAINT` → switch reads → drop old column in next release**.
3. Test destructive or schema-locking migrations against a production-sized clone before running live.
