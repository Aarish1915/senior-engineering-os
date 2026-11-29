#!/usr/bin/env node
/**
 * Zero-LLM 5-tier task classifier & skill auto-router (`senior-skills route`).
 * Classifies user prompts or subagent tasks in <5ms into TRIVIAL, SIMPLE,
 * TARGETED, FULL_STACK, COMPANY, INCIDENT, or BROWNFIELD_AUDIT, returning
 * exact skill paths and compact actionable rules without burning LLM tokens.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const TRIVIAL_RE = /^(ok|okay|k|yes|y|no|n|yep|nope|thanks|thank you|thx|hi|hello|hey|cool|nice|great|sounds good|go ahead|continue|proceed|approve|approved|lgtm|done)[.!?\s]*$/i;
const SIMPLE_RE = /\b(typo|rename|color|padding|margin|font|copy|wording|comment|port\s+\d+|bump\s+version|small\s+fix|one[- ]line|1[- ]line|whitespace|lint\s+fix)\b/i;
const COMPANY_RE = /\b(new\s+(?:app|project|product|saas|platform|startup|system)|build\s+(?:a|an|me)\s+|from\s+scratch|mvp|business\s+idea|product\s+idea|company\s+mode|prd|roadmap)\b/i;
const AUDIT_RE = /\b(audit|brownfield|full\s+review|find\s+all\s+(?:bugs|issues)|takeover|health\s+check|scan\s+repo|codebase\s+review)\b/i;
const INCIDENT_RE = /\b(outage|prod(?:uction)?\s+(?:down|issue|crash|error)|50[0234]|p0\s+incident|rollback|hotfix|memory\s+leak|on-?call|site\s+down)\b/i;
const FULL_STACK_RE = /\b(full[- ]?stack|end[- ]to[- ]end\s+(?:app|feature)|frontend\s+and\s+backend)\b/i;

const DOMAIN_RULES = [
  {
    id: 'security',
    re: /\b(auth|jwt|oauth|oidc|session|password|otp|xss|sqli|sql\s+injection|csrf|bola|idor|cors|csp|hmac|webhook\s+sig|rbac|encrypt|secret|security|vulnerab|hardening)\b/i,
    skills: ['senior-security-engineer', 'application-security-bible'],
    rules: [
      'Server-side allowlist validation & parameterized SQL only',
      'Explicit BOLA/IDOR ownership check on every resource access',
      'Env-only secrets, crypto.randomBytes/randomUUID, sanitize HTML (DOMPurify)',
    ],
  },
  {
    id: 'backend',
    re: /\b(api|endpoint|route|controller|rest|graphql|grpc|express|fastify|nestjs|fastapi|django|flask|webhook|stripe|razorpay|payment|checkout|idempoten|rate\s+limit|queue|worker|backend|server)\b/i,
    skills: ['senior-backend-engineer', 'api-design-mastery'],
    rules: [
      'Validate inputs at boundary; return sanitized errors (no stack traces)',
      'Enforce idempotency keys & ACID transactions on money/inventory mutations',
      'Zero silent catch blocks; structured logging with correlation IDs',
    ],
  },
  {
    id: 'database',
    re: /\b(sql|postgres|postgresql|mysql|sqlite|prisma|drizzle|typeorm|schema|table|migration|index|slow\s+query|explain|deadlock|transaction|for\s+update|database|db|redis)\b/i,
    skills: ['senior-database-engineer', 'database-mastery'],
    rules: [
      'Use integer/numeric cents (never float) for money & UTC timestamptz',
      'Use SELECT ... FOR UPDATE / row locks for concurrent stock/balance updates',
      'Zero-downtime expand/contract migrations; index foreign keys & hot filters',
    ],
  },
  {
    id: 'frontend',
    re: /\b(react|next\.?js|vue|svelte|angular|frontend|component|css|tailwind|layout|responsive|mobile\s+view|form|modal|dashboard|a11y|wcag|keyboard|ui|ux|browser|playwright|hydration|core\s+web\s+vitals)\b/i,
    skills: ['senior-frontend-engineer', 'ui-ux-laws'],
    rules: [
      'Handle loading, empty, error & slow/offline states; avoid fetch waterfalls (Promise.all)',
      'WCAG 2.2 AA: semantic HTML (<button>/<label>), keyboard nav, 375px + 1440px responsive',
      'Never render unsanitized HTML; check browser console === 0 errors',
    ],
  },
  {
    id: 'devops',
    re: /\b(docker|dockerfile|kubernetes|k8s|terraform|ci\/cd|github\s+actions|pipeline|deploy|nginx|vercel|cloudflare|aws|gcp|azure|prometheus|grafana|opentelemetry|sre|slo|monitoring)\b/i,
    skills: ['senior-devops-sre', 'cloud-infrastructure'],
    rules: [
      'Least-privilege IAM; no hardcoded secrets or unpinned :latest production images',
      'Fast PR quality gates (lint, typecheck, tests, secret scan) + documented rollback',
      'Health checks, timeouts & cardinality-bounded telemetry',
    ],
  },
  {
    id: 'qa',
    re: /\b(test|tests|unit\s+test|integration\s+test|e2e|jest|vitest|pytest|playwright|cypress|coverage|flaky|regression|qa|verify|assert)\b/i,
    skills: ['senior-qa-engineer', 'testing-and-qa-mastery'],
    rules: [
      'Cover boundary, auth-denied, empty/null, and concurrency paths — not just happy path',
      'Paste exact fresh test output before claiming pass; never relax assertions to pass',
    ],
  },
  {
    id: 'ai',
    re: /\b(llm|rag|embedding|vector|prompt|agent|ai|mcp|eval|fine[- ]tune|gemini|openai|claude|token|hallucinat|guardrail)\b/i,
    skills: ['senior-ai-ml-engineer', 'ai-application-patterns'],
    rules: [
      'Validate structured LLM outputs strictly; isolate untrusted prompt injection inputs',
      'Benchmark with baseline vs candidate evals; enforce timeouts, budgets & citations',
    ],
  },
  {
    id: 'mobile',
    re: /\b(ios|android|swift|swiftui|kotlin|compose|react\s+native|flutter|mobile\s+app|apk|ipa|push\s+notification|offline\s+sync)\b/i,
    skills: ['senior-mobile-engineer', 'mobile-platform-guide'],
    rules: [
      'Design offline-first sync & retry queues; store tokens in Keychain/Keystore only',
      'Keep UI thread responsive; test slow network, backgrounding & lifecycle restores',
    ],
  },
  {
    id: 'data',
    re: /\b(etl|elt|data\s+pipeline|warehouse|bigquery|snowflake|dbt|spark|kafka|cdc|metrics|analytics|backfill)\b/i,
    skills: ['senior-data-engineer', 'data-pipeline-patterns'],
    rules: [
      'Idempotent backfills, schema contracts, watermarks & DLQ for poisoned rows',
      'Verify join grain & row-count parity before cutover',
    ],
  },
  {
    id: 'refactor_perf',
    re: /\b(refactor|legacy|monorepo|cleanup|deprecate|dead\s+code|perf|performance|latency|optimize|cache|bundle\s+size|p95|p99)\b/i,
    skills: ['principal-staff-engineer', 'ponytail-lean-engineering'],
    rules: [
      'Grep all callers before changing signatures; keep minimal surgical diff',
      'Measure/profile bottleneck first; never drop validations or existing edge-case tests',
    ],
  },
  {
    id: 'architecture',
    re: /\b(architect|architecture|microservice|monolith|system\s+design|adr|scale|ddd|hexagonal)\b/i,
    skills: ['senior-architect', 'system-design-patterns'],
    rules: [
      'Default modular monolith + single relational DB unless measured scale demands split',
      'Record reversible trade-offs & ADRs in DECISIONS.md',
    ],
  },
  {
    id: 'git_ship',
    re: /\b(git|branch|rebase|merge|commit|release|tag|pr|pull\s+request|ship|launch|changelog)\b/i,
    skills: ['git-workflow', 'shipping-protocol'],
    rules: [
      'Verify green tests & clean status before commit/release; never force-push main blindly',
      'Check staged diff for secrets, debug code, or unintended untracked files',
    ],
  },
];

function matchDomains(text) {
  const hits = [];
  for (const rule of DOMAIN_RULES) {
    if (rule.re.test(text)) hits.push(rule);
  }
  return hits;
}

function loadSkillsIndex(rootDir) {
  if (!rootDir) return null;
  const idxPath = path.join(rootDir, 'skills-index.json');
  if (!fs.existsSync(idxPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(idxPath, 'utf8'));
  } catch {
    return null;
  }
}

function formatDirective(result, options = {}) {
  if (result.skip) return '';
  const maxChars = Number(options.maxChars || (options.isSubagent ? 680 : 480));
  const skillRefs = result.skills.map((s) => `skills/${s}/SKILL.md`).join(', ');
  const header = options.isSubagent
    ? `[SUBAGENT ROLE ROUTE — ${result.tier}] Apply: ${skillRefs}`
    : `[AUTO-ROUTED SKILLS — ${result.tier}${result.workflow ? ` | ${result.workflow}` : ''}] Load/apply: ${skillRefs}`;

  const lines = [header];
  for (const rule of result.rules.slice(0, 4)) {
    const candidate = `- ${rule}`;
    if (lines.join('\n').length + candidate.length + 1 <= maxChars) {
      lines.push(candidate);
    }
  }
  return lines.join('\n');
}

function classifyAndRoute(prompt = '', options = {}) {
  const text = String(prompt || '').trim();
  const isSubagent = Boolean(options.isSubagent);
  const roleHint = String(options.role || '').trim();
  const combined = roleHint ? `${roleHint} ${text}`.trim() : text;

  if (!combined || (!isSubagent && (combined.length < 10 || TRIVIAL_RE.test(combined)))) {
    return {
      tier: 'TRIVIAL',
      skip: true,
      workflow: null,
      skills: [],
      rules: [],
      compactDirective: '',
    };
  }

  const domainHits = matchDomains(combined);
  const seenSkills = new Set();
  const seenRules = new Set();
  const skills = [];
  const rules = [];
  const pushSkill = (s) => {
    if (s && !seenSkills.has(s)) {
      seenSkills.add(s);
      skills.push(s);
    }
  };
  const pushRule = (r) => {
    if (r && !seenRules.has(r)) {
      seenRules.add(r);
      rules.push(r);
    }
  };

  let tier = 'TARGETED';
  let workflow = null;

  const hasFrontend = domainHits.some((h) => h.id === 'frontend');
  const hasServerOrDb = domainHits.some((h) => h.id === 'backend' || h.id === 'database');

  if (!isSubagent && INCIDENT_RE.test(combined)) {
    tier = 'INCIDENT';
    workflow = 'workflows/incident-response.md';
    pushSkill('incident-response');
    pushSkill('debugging-protocol');
    pushRule('Stabilize/rollback service FIRST before refactoring; preserve logs & postmortem to MISTAKES.md');
  } else if (!isSubagent && AUDIT_RE.test(combined)) {
    tier = 'BROWNFIELD_AUDIT';
    workflow = 'workflows/brownfield-company-audit.md';
    pushSkill('brownfield-company-audit');
    pushSkill('principal-staff-engineer');
    pushRule('Audit ALL 8 lanes (Architecture, Backend, DB, Security, Frontend/UI-UX, QA, DevOps, Lean) with file:line P0-P3');
  } else if (!isSubagent && COMPANY_RE.test(combined)) {
    tier = 'COMPANY';
    workflow = 'bundles/company-full-team.md';
    pushSkill('ceo-product-visionary');
    pushSkill('cto-vp-engineering');
    pushSkill('engineering-manager');
    pushRule('Run CEO (GOAL.md) -> CTO/Architect (FIRST_PLAN.md, DECISIONS.md) -> EM atomic slices (CURRENT_PLAN.md); wait for approval');
  } else if (FULL_STACK_RE.test(combined) || (hasFrontend && hasServerOrDb)) {
    tier = 'FULL_STACK';
    workflow = 'workflows/incremental-implementation.md';
    pushSkill('incremental-implementation');
    pushRule('Build thin verified vertical slices across API + DB + UI + Tests; check callers before edits');
  } else if (!isSubagent && SIMPLE_RE.test(combined) && combined.length < 160 && domainHits.length <= 1) {
    tier = 'SIMPLE';
    workflow = 'meta/ponytail-lean-engineering.md';
    pushSkill('ponytail-lean-engineering');
    pushSkill('verify-before-done');
    pushRule('Minimal surgical diff; grep callers first; verify changed behavior without over-engineering');
  }

  const maxSkills = isSubagent ? 3 : 4;
  // Pass 1: ensure every matched domain contributes its primary specialist role first
  for (const hit of domainHits) {
    if (skills.length < maxSkills && hit.skills[0]) pushSkill(hit.skills[0]);
    for (const r of hit.rules) {
      if (rules.length < 4) pushRule(r);
    }
  }
  // Pass 2: fill remaining slots with supporting domain bibles
  for (const hit of domainHits) {
    for (const s of hit.skills.slice(1)) {
      if (skills.length < maxSkills) pushSkill(s);
    }
  }

  if (skills.length === 0) {
    tier = isSubagent ? 'SPECIALIST' : 'GENERAL';
    pushSkill('strict-skill-gate');
    pushSkill('ponytail-lean-engineering');
    pushSkill('verify-before-done');
    pushRule('Read target files & manifests before editing; reuse existing code; verify before claiming done');
  }

  // Validate against skills-index.json when present so unknown names cannot leak
  const idx = loadSkillsIndex(options.rootDir);
  const validSet = idx && Array.isArray(idx.skills) ? new Set(idx.skills.map((x) => x.name)) : null;
  const filteredSkills = validSet ? skills.filter((s) => validSet.has(s)) : skills;

  const result = {
    tier,
    skip: false,
    workflow,
    skills: filteredSkills.length ? filteredSkills : skills,
    rules,
    compactDirective: '',
  };
  result.compactDirective = formatDirective(result, options);
  return result;
}

module.exports = { classifyAndRoute, DOMAIN_RULES };

if (require.main === module) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const isSub = args.includes('--subagent');
  const promptText = args.filter((a) => a !== '--json' && a !== '--subagent').join(' ');
  const rootDir = path.resolve(__dirname, '..');
  const res = classifyAndRoute(promptText, { rootDir, isSubagent: isSub });
  if (asJson) {
    process.stdout.write(JSON.stringify(res, null, 2) + '\n');
  } else if (res.skip) {
    console.log('[TRIVIAL] No skill overhead needed.');
  } else {
    console.log(res.compactDirective);
  }
}
