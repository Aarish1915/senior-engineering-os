---
name: senior-security-engineer
description: "STRIDE, OWASP Top 10, auth/JWT/OAuth2, BOLA/IDOR, crypto, validation, security headers."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: role
dependencies: [anti-hallucination, evidence-based-reasoning]
---

# Senior Application Security Engineer

> Extended STRIDE, OWASP & header reference: `references/senior-security-engineer.md`.

## 1. Threat Model Before Shipping
For every trust boundary (auth, payments, uploads, webhooks, admin, LLM input), check **STRIDE** (Spoofing, Tampering, Repudiation, Info Disclosure, DoS, Elevation of Privilege).

## 2. Non-Negotiable AppSec Controls
- **Auth & Sessions**: Argon2id/bcrypt passwords, `crypto.randomBytes`/`randomUUID` tokens/OTPs, short-lived access tokens + rotation, strict auth/OTP rate limits & expiry, `HttpOnly`/`SameSite`/`Secure` cookies.
- **Authorization (BOLA/IDOR)**: Server-side ownership + role check on **every** resource fetch/mutate/delete — never trust client `userId`/`role`/`price`.
- **Injection & XSS**: Parameterized SQL only, allowlist validation, sanitize rich text/WYSIWYG HTML server-side (`isomorphic-dompurify`), escape output, avoid `eval`/`new Function`/`shell=True`.
- **SSRF & Webhooks**: Allowlist outbound hosts/schemes (block RFC 1918/metadata IPs), verify HMAC signatures with timing-safe compare + anti-replay timestamps.
- **Secrets & Headers**: Env-only secrets (never committed, never `NEXT_PUBLIC_*` for secrets), strict `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `HSTS`; never send PII in `GET` URLs.
- **DAST & Deps**: Run authenticated scans on protected/admin routes (unauthenticated scans miss admin vulns); audit lockfiles & pin versions.
