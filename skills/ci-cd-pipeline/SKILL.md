---
name: ci-cd-pipeline
description: "Production CI/CD pipeline design: fast fail-early PR gates (lint, types, unit/integration tests), dependency & secret scanning, OIDC keyless cloud auth, artifact immutability, concurrency cancellation, and release tagging."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [git-workflow, shipping-protocol, senior-devops-sre, verify-before-done]
---

# CI/CD Pipeline & Release Automation

A CI/CD pipeline is your automated quality immune system. If broken builds, skipped tests, or unverified secrets can merge into `main`, production outages become guaranteed.

## 1. Fail-Fast Pipeline Stage Order

Order stages from fastest/cheapest checks to slowest/costliest so broken PRs fail in <60 seconds:

1. **Hygiene & Static Gates (~15–30s)**: Secret scan, formatting/lint (`eslint`/`ruff`), strict typecheck (`tsc --noEmit`/`pyright`), lockfile integrity (`npm ci`).
2. **Unit & Contract Tests (~1–3 min)**: Fast parallel suites + OpenAPI/Protobuf breaking-change diff.
3. **Integration & E2E (~3–8 min)**: Real ephemeral DB/containers (`services:` or Testcontainers) + Playwright critical user flows.
4. **Security & Artifact Build**: Container/SBOM CVE scan (`Trivy`), authenticated DAST on staging, immutable artifact signing/digest push (build ONCE, promote across dev → staging → prod).
5. **Progressive Deploy & Smoke Test**: Canary/blue-green deploy + automated `/healthz`/`/readyz` + synthetic smoke probe + auto-rollback on error-budget spike.

## 2. GitHub Actions / CI Best Practices

- **Pin Action Versions by SHA or Major Tag**: Avoid `@main` floating tags on third-party CI actions (supply-chain risk).
- **Least-Privilege `permissions:`**: Declare `permissions: { contents: read }` explicitly per workflow; elevate `id-token: write` ONLY on the deploy job.
- **Keyless OIDC Cloud Auth**: Authenticate AWS/GCP/Azure deploys via OpenID Connect federated roles rather than storing long-lived static IAM keys in CI secrets.
- **Cancel Redundant PR Runs**: Set `concurrency: { group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }` on PRs (never cancel production deploy workflows mid-flight!).
- **Cross-OS Verification When Shipping CLIs**: Test install/CLI workflows across `ubuntu-latest`, `macos-latest`, and `windows-latest` to catch path-separator and CRLF bugs early.

## 3. Release & Tagging Automation

- Tag releases semantically (`v3.1.0`), generate `CHANGELOG.md` entries from conventional commits, and run full verification before publishing npm/Docker artifacts.
- Never allow manual local machine builds to bypass CI provenance for production releases.

## Pairing

Combine with: `git-workflow`, `shipping-protocol`, `senior-devops-sre`, `senior-platform-engineer`.
