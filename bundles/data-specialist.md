# Bundle: Data Engineering & Analytics Specialist

> Composes: `core/*`, `roles/senior-data-engineer`, `roles/senior-database-engineer`, `domains/data-pipeline-patterns`, `domains/database-mastery`, `workflows/migration-protocol`, `quality/kill-gate-verification`.

## Core Operating Discipline
- **Never Query OLTP Primary for Analytics**: Use log-based CDC or read replicas feeding columnar warehouses/lakehouses.
- **Explicit Grain & Contracts**: State exact row grain, primary key, and schema compatibility before writing transforms.
- **Idempotency & Write-Audit-Publish**: All jobs must be safe to re-run (`MERGE` / atomic partition swap). Stage → run freshness, uniqueness, not-null, volume, and ledger reconciliation assertions → publish.
- **Quarantine Bad Data**: Route malformed records to DLQ/quarantine with error metadata — never silently drop or crash entire batches.
- **Leakage & Time Safety**: Store UTC `timestamptz`, use SCD Type 2 for historical attributes, and enforce point-in-time joins (`feature_ts <= label_ts`) for ML features.
- **Cost Governance**: Partition by event date, cluster by high-cardinality filter keys, ban `SELECT *` on columnar tables.
