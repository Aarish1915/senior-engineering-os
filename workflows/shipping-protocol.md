---
name: shipping-protocol
description: "Pre-launch checklist, staged rollout, monitoring setup, rollback plan. Don't just yeet to production."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: workflow
---

# Shipping Protocol

## Pre-Launch Checklist
- [ ] All tests pass (unit + integration + E2E)
- [ ] Security hardening pass completed
- [ ] Performance verified under expected load
- [ ] API documentation updated
- [ ] Runbook/playbook for common failures
- [ ] Monitoring dashboards configured
- [ ] Alerts set for key SLIs
- [ ] Feature flags configured for gradual rollout
- [ ] Rollback procedure documented and tested
- [ ] Data migration (if any) tested on production-sized data
- [ ] Changelog / release notes written

## Deployment Strategy
1. **Deploy to staging** → Run E2E tests → Manual verification
2. **Canary release** (1-5% traffic) → Monitor for 15-30 min → Check error rate, latency, logs
3. **Gradual rollout** (10% → 25% → 50% → 100%) → Monitor at each stage
4. **Full deployment** → Continue monitoring for 24 hours

## Rollback Criteria
Roll back immediately if:
- Error rate increases >2x baseline
- P95 latency increases >3x baseline
- Any data integrity issue
- Any security vulnerability discovered

## Post-Deploy
- [ ] Smoke tests pass in production
- [ ] Key user flows verified
- [ ] Monitoring shows normal patterns
- [ ] No unexpected errors in logs
- [ ] Communicate deployment to stakeholders

## Integration
Pairs with: `production-readiness`, `senior-devops-sre`, `verify-before-done`.
