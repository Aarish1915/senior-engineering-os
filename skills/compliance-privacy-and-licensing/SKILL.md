---
name: compliance-privacy-and-licensing
description: "Engineering reference for GDPR/DPDP/CCPA privacy, PII minimization, right-to-erasure pipelines, PCI-DSS scope minimization, HIPAA safeguards, SOC2 audit trails, and open-source license risk (GPL/AGPL contamination)."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-security-engineer, senior-database-engineer, cto-vp-engineering]
---

# Compliance, Privacy & OSS Licensing

Compliance failures stop enterprise deals, trigger regulatory fines, and force expensive emergency rewrites. Engineer privacy boundaries, audit trails, and license hygiene directly into the schema and CI pipeline.

## 1. PII Minimization & GDPR / DPDP / CCPA Engineering

- **Collect & Retain Only What You Need**: Separate **PII tables** (`email`, `phone`, `address`, `gov_id`) from immutable analytics/ledger tables using pseudonymous `user_id` foreign keys.
- **Hard Deletion vs Soft Deletion**: Soft-delete (`deleted_at`) does NOT satisfy legal right-to-erasure (`GDPR Art. 17` / `DPDP`). Implement an asynchronous **Crypto-Shredding or Anonymization Job**:
  1. Scrub PII columns (`email = 'deleted_' + id + '@anon.invalid'`, wipe tokens/OAuth links/IP logs).
  2. Delete user-uploaded objects in S3/GCS AND purge search index entries (Elasticsearch/OpenSearch/vector DB chunks).
  3. Preserve anonymized financial invoice IDs where tax law legally mandates retention (document legal basis in `DECISIONS.md`).
- **Zero PII in Telemetry & URLs**: Never put emails, phone numbers, tokens, or names in GET query strings, server access logs, APM traces, or LLM prompts without redaction.
- **Retention TTLs**: Automate DB/log/backup expiration schedules (`30d` logs, `90d` expired sessions, etc.).

## 2. PCI-DSS, HIPAA & SOC2 Technical Boundaries

| Standard | Core Engineering Rule |
|---|---|
| **PCI-DSS (Payments)** | **Never let raw card numbers (PAN/CVV) touch your servers.** Use Stripe/Razorpay hosted Elements/Checkout tokenization so your backend holds only opaque payment tokens and webhooks. |
| **HIPAA (Health Data)** | Encrypt at rest (KMS) and in transit (TLS 1.2+), enforce BAA-covered vendors only (never paste PHI into consumer LLM APIs without BAA + zero-retention), log every read/export of patient records. |
| **SOC2 / Enterprise Audit** | Immutable append-only audit log (`actor_id`, `action`, `target_id`, `ip`, `timestamp`, `outcome`), MFA + SSO enforced on admin/infra access, branch protection + required PR reviews in git. |

## 3. Open-Source License Hygiene

Before adding ANY dependency (`package.json`, `requirements.txt`, `Cargo.toml`, `go.mod`):
- **Permissive (Safe for Commercial SaaS/Proprietary)**: `MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`.
- **Weak Copyleft (Check Dynamic Linking / Modification Rules)**: `LGPL`, `MPL-2.0`.
- **Strong / Network Copyleft (Red Flag for Proprietary Code)**: `GPL-2.0/3.0`, `AGPL-3.0` (AGPL triggers source disclosure even over SaaS network endpoints!). Flag immediately to `cto-vp-engineering` / legal before installing.
- **Run License Audits in CI**: Generate SBOM (`syft` / `cyclonedx`) and check dependency licenses automatically on PRs.
