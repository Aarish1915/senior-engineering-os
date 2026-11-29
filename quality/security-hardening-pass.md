---
name: security-hardening-pass
description: "Security checklist to run before shipping: input validation, auth, secrets scan, headers, dependency audit, OWASP Top 10 review."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: quality
---

# Security Hardening Pass

Run this checklist before any production deployment. Each item is pass/fail.

## Checklist

### Input Validation
- [ ] Every API endpoint validates all input parameters (server-side)
- [ ] Validation uses allowlists, not denylists
- [ ] File uploads validate type, size, and content (not just extension)
- [ ] Rich text/HTML input is sanitized server-side (DOMPurify/isomorphic-dompurify)

### Authentication
- [ ] Passwords hashed with bcrypt (cost 12+) or argon2id
- [ ] JWT access tokens are short-lived (≤15 minutes)
- [ ] Refresh tokens stored in httpOnly secure cookies, rotated on use
- [ ] MFA available for sensitive accounts
- [ ] Login/register/reset endpoints are rate-limited

### Authorization
- [ ] Every endpoint checks authorization (not just authentication)
- [ ] Resource ownership verified: `resource.userId === req.user.id`
- [ ] Admin endpoints protected with role checks
- [ ] No BOLA/IDOR vulnerabilities (test by accessing other users' resources)

### Secrets
- [ ] No hardcoded secrets in source code
- [ ] No secrets in environment files committed to git
- [ ] Secrets loaded from environment variables or secret manager
- [ ] No secrets in log output
- [ ] API keys have minimum required permissions

### Security Headers
- [ ] `Content-Security-Policy` configured and restrictive
- [ ] `Strict-Transport-Security` with long max-age
- [ ] `X-Frame-Options: DENY` (or frame-ancestors in CSP)
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`

### Dependencies
- [ ] `npm audit` / `pip audit` shows no critical/high vulnerabilities
- [ ] Lockfile committed and up to date
- [ ] No unnecessary dependencies

### Data
- [ ] No PII in GET request URLs
- [ ] No sensitive data in client-side logs or error tracking
- [ ] SQL queries use parameterized statements only
- [ ] Error responses don't leak stack traces or internal details

### CORS
- [ ] `Access-Control-Allow-Origin` is NOT `*` for authenticated endpoints
- [ ] Allowed origins are explicitly listed
- [ ] Credentials mode configured correctly

## Report Format
```
Security Hardening Pass: [DATE]
- Input Validation: ✅ / ❌ [details]
- Authentication: ✅ / ❌ [details]
- Authorization: ✅ / ❌ [details]
- Secrets: ✅ / ❌ [details]
- Headers: ✅ / ❌ [details]
- Dependencies: ✅ / ❌ [details]
- Data: ✅ / ❌ [details]
- CORS: ✅ / ❌ [details]
```

## Integration
Pairs with: `senior-security-engineer` (deep security), `production-readiness` (full launch checklist), `verify-before-done` (overall verification).
