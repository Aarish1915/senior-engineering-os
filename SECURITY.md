# Security Policy

## Scope & Architecture
**Senior Engineering OS** ships zero external runtime dependencies across its CLI (`bin/cli.js`), scripts (`scripts/*.js`), and lifecycle hooks (`hooks/*.js`).

## Security Guarantees in Tooling
1. **No Arbitrary Code Execution in Parsers**: Static mapping (`scripts/repo-map.js`) and static scanning (`scripts/repo-audit-scanner.js`) read repository text as passive strings — they never `eval`, import, or execute untrusted target repository code.
2. **Non-Destructive Config Merging**: `scripts/platform-installer.js` parses existing JSON configs strictly and refuses to overwrite malformed user settings files.
3. **Subprocess & Path Safety**: CLI and hooks invoke binaries via `execFileSync` argument arrays (no unescaped shell string interpolation) and isolate turn state by SHA-256 hash of resolved workspace paths.
4. **Isolated Benchmark Fixtures**: `evals/fixtures/broken-shop-api/` contains intentionally vulnerable sample code solely for grading static scanners and LLM audits. It must never be deployed or executed in production.

## Reporting a Vulnerability
If you discover a security bug in any CLI script, hook, or installer, please open a private security advisory on GitHub (`https://github.com/Aarish1915/senior-engineering-os/security/advisories`) or contact the maintainer with reproduction steps before public disclosure.
