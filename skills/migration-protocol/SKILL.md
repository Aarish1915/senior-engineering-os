---
name: migration-protocol
description: "Zero-downtime migration workflow for databases, APIs, and infrastructure: assess blast radius → expand/contract → dual-write → batched backfill → parity verify → read cutover → delayed cleanup."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [senior-database-engineer, database-mastery, shipping-protocol]
---

# Zero-Downtime Migration Protocol

Never perform in-place breaking renames, drops, or giant table locks on live production systems where old and new application versions overlap during rolling deployments.

## The 6-Phase Expand/Contract Pattern (Databases)

1. **Assess & Dry-Run**: Measure row counts, lock impact, index build time, and rollback complexity on a **production-sized staging snapshot** first.
2. **Expand (Backward-Compatible)**: Add new nullable columns, new tables, or new indexes using `CREATE INDEX CONCURRENTLY` (never lock production writes). Set explicit `lock_timeout` and `statement_timeout`.
3. **Dual-Write Deploy**: Ship application code that writes to **both** old and new structures while still reading safely from old (or tolerating nulls on new).
4. **Batched Backfill**: Migrate historical rows in bounded chunks (`LIMIT 1000` with brief pauses/checkpoints) instead of one massive transaction that fills WAL logs and stalls replicas.
5. **Parity Verify & Read Cutover**: Compare row counts, checksums, and edge cases between old and new columns/stores before switching reads behind a feature flag/canary.
6. **Contract (Separate Future Deploy)**: Only after old application instances are gone and rollback window has passed, drop old columns/tables in an independent cleanup migration.

## API & Contract Deprecation Rules

- Prefer additive fields over modifying types/meanings of existing fields.
- When breaking changes are unavoidable: publish `/v2/`, emit RFC 8594 `Deprecation` and `Sunset` headers on `/v1/`, instrument consumer traffic telemetry, notify active consumers, and retire `/v1/` only after usage hits zero or sunset passes.

## Mandatory Safety Gates

- Never bundle destructive `DROP COLUMN` / `DROP TABLE` in the same deploy as code that stops reading them.
- Always script and **test the rollback path** before starting live migration.
- Log the schema/migration contract decision and timeline in `DECISIONS.md`.

## Pairing
Combine with: `senior-database-engineer`, `database-mastery`, `shipping-protocol`, `production-readiness`.
