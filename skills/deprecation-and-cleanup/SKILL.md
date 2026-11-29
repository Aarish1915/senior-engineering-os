---
name: deprecation-and-cleanup
description: "Safe sunsetting and deletion of legacy endpoints, features, config flags, and dead code: traffic telemetry, Sunset headers, grep-verified zero callers, parallel dark-read verification, and reversible cleanup."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
dependencies: [migration-protocol, ponytail-lean-engineering, git-workflow]
---

# Safe Deprecation & Legacy Cleanup

Deleting unused code and retiring old APIs makes systems faster and safer — **unless an invisible caller, cron job, webhook partner, or mobile app version still depends on it.** Never delete first and apologize later.

## 1. API & Feature Deprecation Sequence

1. **Instrument Usage First**: Add metrics/logs tracking callers (`client_id`, `user_agent`, `route`) for at least one full business cycle (e.g., 14–30 days) BEFORE declaring an endpoint unused.
2. **Announce & Emit Standard Headers**: Return `Deprecation: true` and `Sunset: <HTTP-date>` (RFC 8594 / 9745) + `Link: <migration-guide>; rel="deprecation"` on old HTTP responses.
3. **Provide Automated Migration Path**: Document exact old → new field/endpoint mapping and ship backward-compatible adapters where feasible.
4. **Scream Test / Soft Disable**: Behind a feature flag, temporarily disable or rate-limit/warn old consumers in staging or short maintenance windows before permanent deletion.
5. **Remove Cleanly in Isolated Commit**: Delete dead route, schemas, tests, and feature-flag branches in one clean reversible commit.

## 2. Dead Code Deletion Checklist (Zero Broken Dynamic Callers)

Before deleting ANY function, component, table, or dependency:
- [ ] Grep the **entire repository** (source, tests, fixtures, CI scripts, cron definitions, Dockerfiles, SQL views, dynamic route/config strings) — never trust IDE "0 references" alone for reflection/dynamic imports.
- [ ] Check recent production logs/metrics if removing a webhook, job, or route.
- [ ] Run full build + test suite (`verify-before-done`) immediately after deletion.
- [ ] Check `package.json` / lockfile so removed code's unused dependencies are uninstalled cleanly too.

## 3. Anti-Patterns to Avoid

| ❌ Anti-Pattern | ✅ Safe Standard |
|---|---|
| Deleting an API route without checking metrics/logs | Emit `Deprecation` + `Sunset` headers and monitor traffic to zero first |
| Dropping DB column in same deploy as stopping reads | Split read-removal and column-drop across separate verified releases (`migration-protocol`) |
| Trusting IDE "0 references" alone | Grep raw strings, SQL, CI scripts, cron specs, and dynamic route maps across entire repo |
| Leaving unused `npm` dependencies behind | Remove orphaned packages and re-verify lockfile + build |

## Pairing

Combine with: `migration-protocol`, `ponytail-lean-engineering`, `monorepo-and-legacy-refactoring`, `api-design-mastery`.
