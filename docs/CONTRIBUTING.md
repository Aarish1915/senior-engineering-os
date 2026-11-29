# Contributing

Contributions are welcome! To keep this repository reliable, compact, and portable across every AI model:

1. **Follow Skill Format**: Every skill file under `core/`, `roles/`, `domains/`, `workflows/`, `quality/`, or `meta/` must include YAML frontmatter (`name`, `description`, `version`, `author`, `license`, `platform`, `category`) and >= 25 lines of concrete, non-fluff guidance.
2. **Stay Model-Agnostic**: Skills must never depend on proprietary tool names of one vendor. Where hooks or CLI tools are optional accelerators, keep pure markdown rules self-sufficient.
3. **Zero External Dependencies in Core Tooling**: `bin/cli.js`, `scripts/*.js`, `scripts/*.mjs`, and `hooks/*.js` use only standard Node.js built-ins.
4. **Verify Before Opening a PR**:
   ```bash
   node scripts/verify.mjs
   ```
   All checks must pass before submitting changes.
