---
name: application-security-bible
description: "Comprehensive AppSec reference covering OWASP Top 10, ASVS, BOLA/IDOR defense, auth/JWT/OAuth2-PKCE, input validation, XSS/Mutation-XSS/SQLi/SSRF prevention, cryptography, security headers, and authenticated DAST scanning."
version: 1.0.0
author: Aarish Ali
license: MIT
platform: universal
category: domain
dependencies: [senior-security-engineer, security-hardening-pass]
---

# Application Security Bible

Security bugs are rarely exotic zero-days; 90% of real breaches come from missing authorization checks, unsanitized input, weak session handling, leaked secrets, and misconfigured headers. **Assume compromise at every boundary.**

## 1. Access Control & BOLA/IDOR (Top API Killer)

Authentication ("who are you?") is NOT Authorization ("do you own this record?").
- Enforce authorization inside a centralized middleware/service policy AND scope every DB query by ownership/tenant (`WHERE id = $1 AND organization_id = $2`).
- Reject **Mass Assignment**: explicitly pick allowed fields via Zod/Pydantic/DTO schemas — never pass `req.body` directly into `db.user.update(req.body)`.
- **Deny by default**: Unannotated routes must reject access rather than defaulting to public.

## 2. Injection, XSS & Mutation-XSS Defense

| Attack Vector | Vulnerable Pattern | Mandatory Defense |
|---|---|---|
| **SQL / NoSQL Injection** | String interpolation `` `SELECT * WHERE id = ${id}` `` or raw `$where` objects | Parameterized prepared statements (`$1`, `?`), typed ORM builders, schema validation rejecting `$` operator keys |
| **Reflected / Stored XSS** | Inserting raw user input into `innerHTML`, `dangerouslySetInnerHTML`, `v-html` | Context-aware auto-escaping + strict `Content-Security-Policy` |
| **Mutation XSS (WYSIWYG)** | Trusting HTML produced by frontend rich-text editors (Quill/TipTap) | **Always sanitize HTML server-side** with `isomorphic-dompurify` before saving to DB |
| **Command Injection** | `exec("convert " + filename)` | `execFile(bin, [args])` with `shell: false` + strict allowlist validation |
| **Path Traversal** | `path.join(baseDir, userFilename)` | `path.resolve`, verify `.startsWith(resolvedBase + path.sep)`, reject `..` and null bytes |
| **SSRF** | Server fetches arbitrary `req.body.webhookUrl` | Allowlist domains/schemes (`https:`), resolve DNS and block private/loopback/metadata IPs (`169.254.169.254`, `10.0.0.0/8`, `127.0.0.0/8`) before connecting, disable redirects |

## 3. Auth, Sessions & Cryptography

- **Passwords**: `argon2id` (preferred) or `bcrypt` (cost >= 12); enforce breach-list check or min 12 chars without silly composition rules that shrink entropy.
- **Tokens & Randomness**: Use `crypto.randomBytes` / `crypto.randomUUID` for OTPs, reset tokens, API keys, and CSRF tokens — never `Math.random()`. Store hashed tokens (`SHA-256`) in DB for password resets and API keys.
- **JWT & Sessions**: Keep access tokens short-lived (`5–15 min`), use asymmetric `RS256`/`ES256` or strong secret, validate `alg` explicitly (reject `none`), store browser sessions in `HttpOnly; Secure; SameSite=Lax` (or `Strict`) cookies, and support immediate revocation on logout/password change.
- **Auth Rate Limits**: Throttle login, OTP verification (expire <=10 min, max 5 tries), and password reset per IP + per account identifier.

## 4. Headers, CORS & Automated Scanning

- Never configure `Access-Control-Allow-Origin: *` alongside `Access-Control-Allow-Credentials: true` or reflect unvalidated `Origin` headers.
- Set `X-Frame-Options: DENY` (`frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, and tight `Content-Security-Policy`.
- **SRI False Positive Warning**: Do NOT attach Subresource Integrity (`integrity=`) hashes to dynamic third-party scripts (Stripe, Razorpay, Google Analytics) — third-party updates change the hash and break checkout/analytics in production.
- **DAST Blindspots**: Unauthenticated OWASP ZAP / DAST runs miss protected admin & tenant workflows. Always wire valid test-account session cookies/tokens into CI DAST scans.
