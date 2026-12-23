#!/usr/bin/env node
/**
 * Zero-LLM precision task classifier & skill auto-router v2 (`senior-skills route`).
 * Strips slash commands before matching, classifies non-coding modes (TRIVIAL,
 * CONCEPTUAL_QA, ANALYTICS, META_RESEARCH) to eliminate false-positive skill noise,
 * and routes coding/architecture tasks to minimal high-signal checklists in <5ms.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const SLASH_CMD_RE = /(?:^|\s)\/[a-z][a-z0-9_-]*/gi;
const TRIVIAL_RE = /^(?:ok|okay|k|yes|y|no|n|yep|nope|thanks|thank\s+you|thx|cool|nice|great|awesome|perfect|sounds\s+good|looks\s+good|go\s+ahead|continue|proceed|approve|approved|lgtm|done|hi|hello|hey)(?:[,\s]+(?:looks\s+good|great|awesome|thanks|thank\s+you|all\s+good|perfect))*[.!?\s]*$/i;
const ACTION_VERB_RE = /\b(fix|add|build|create|implement|write|update|edit|modify|refactor|optimize|migrate|deploy|configure|harden|debug|audit|review|scan|test|remove|delete|patch|upgrade)\b/i;
const CONCEPTUAL_RE = /^(?:please\s+)?(?:explain|what\s+is|what\s+are|how\s+does|how\s+do|why\s+does|difference\s+between|when\s+should\s+i\s+use|tell\s+me\s+about)\b/i;
const ANALYTICS_RE = /\b(github\s+traffic|unique\s+visitors|unique\s+cloners|referring\s+sites|popular\s+content|page\s+views|followers|stargazers)\b/i;
const META_RESEARCH_RE = /\b(online\s+research|official\s+docs|compare\s+.+\s+(?:against|vs|with)|how\s+(?:others|official)\s+do|plan\s+how\s+to\s+reduce)\b/i;
const SIMPLE_RE = /\b(typo|rename|color|padding|margin|font|copy|wording|comment|port\s+\d+|bump\s+version|small\s+fix|one[- ]line|1[- ]line|whitespace|lint\s+fix)\b/i;
const COMPANY_RE = /\b(new\s+(?:app|project|product|saas|platform|startup|system)|build\s+(?:a|an|me)\s+.+\b(?:mvp|saas|app|product)|from\s+scratch|mvp|business\s+idea|product\s+idea|company\s+mode|prd|roadmap)\b/i;
const AUDIT_RE = /\b(audit|brownfield|full\s+review|find\s+all\s+(?:bugs|issues)|takeover|health\s+check|scan\s+repo|codebase\s+review)\b/i;
const INCIDENT_RE = /\b(outage|prod(?:uction)?\s+(?:down|issue|crash|error)|50[0234]|p0\s+incident|rollback|hotfix|memory\s+leak|on-?call|site\s+down)\b/i;
const FULL_STACK_RE = /\b(full[- ]?stack|end[- ]to[- ]end\s+(?:app|feature)|frontend\s+and\s+backend)\b/i;

const DOMAIN_RULES = [
  {
    id: 'security',
    re: /\b(auth|jwt|oauth|oidc|session|password|otp|xss|sqli|sql\s+injection|csrf|bola|idor|cors|csp|hmac|webhook\s+sig|rbac|encrypt|secret|security|vulnerab|hardening)\b/i,
    skills: ['senior-security-engineer', 'application-security-bible'],
    rules: ['Allowlist validation, parameterized SQL, BOLA/IDOR checks & env-only secrets'],
  },
  {
    id: 'backend',
    re: /\b(api|endpoint|route|controller|rest|graphql|grpc|express|fastify|nestjs|fastapi|django|flask|webhook|stripe|razorpay|payment|checkout|idempoten|rate\s+limit|queue|worker|backend|server)\b/i,
    skills: ['senior-backend-engineer', 'api-design-mastery'],
    rules: ['Validate boundary input; idempotency + ACID tx for money/stock; no silent catch'],
  },
  {
    id: 'database',
    re: /\b(sql|postgres|postgresql|mysql|sqlite|prisma|drizzle|typeorm|schema|table|migration|index|slow\s+query|explain\s+analyze|query\s+plan|deadlock|transaction|for\s+update|database|db|redis)\b/i,
    skills: ['senior-database-engineer', 'database-mastery'],
    rules: ['Numeric cents (not float), UTC timestamptz, SELECT ... FOR UPDATE & indexed FKs'],
  },
  {
    id: 'frontend',
    re: /\b(react|next\.?js|vue|svelte|angular|frontend|component|css|tailwind|layout|responsive|mobile\s+view|form|modal|dashboard|a11y|wcag|keyboard|ui|ux|browser|playwright|hydration|core\s+web\s+vitals)\b/i,
    skills: ['senior-frontend-engineer', 'ui-ux-laws'],
    rules: ['Loading/empty/error/offline states, no fetch waterfalls, WCAG AA & console=0'],
  },
  {
    id: 'devops',
    re: /\b(docker|dockerfile|kubernetes|k8s|terraform|ci\/cd|ci\s+pipeline|github\s+actions|pipeline|deploy|nginx|vercel|cloudflare|aws|gcp|azure|prometheus|grafana|opentelemetry|sre|slo|monitoring)\b/i,
    skills: ['senior-devops-sre', 'cloud-infrastructure'],
    rules: ['Least-privilege IAM, pinned images, idempotent CI gates & rollback path'],
  },
  {
    id: 'qa',
    re: /\b(test|tests|unit\s+test|integration\s+test|e2e|jest|vitest|pytest|playwright|cypress|coverage|flaky|regression|qa|verify|assert)\b/i,
    skills: ['senior-qa-engineer', 'testing-and-qa-mastery'],
    rules: ['Test boundary/error/auth paths; paste real test output (never weaken asserts)'],
  },
  {
    id: 'ai',
    re: /\b(llm|rag|embedding|vector|prompt|agent|mcp|eval|fine[- ]tune|gemini|openai|claude|token|hallucinat|guardrail)\b/i,
    skills: ['senior-ai-ml-engineer', 'ai-application-patterns'],
    rules: ['Schema-validate outputs, guard injection boundaries, benchmark with evals'],
  },
  {
    id: 'mobile',
    re: /\b(ios|android|swift|swiftui|kotlin|compose|react\s+native|flutter|mobile\s+app|apk|ipa|push\s+notification|offline\s+sync)\b/i,
    skills: ['senior-mobile-engineer', 'mobile-platform-guide'],
    rules: ['Offline-first retry queues & Keychain/Keystore storage; keep UI thread smooth'],
  },
  {
    id: 'data',
    re: /\b(etl|elt|data\s+pipeline|warehouse|bigquery|snowflake|dbt|spark|kafka|cdc|metrics|backfill)\b/i,
    skills: ['senior-data-engineer', 'data-pipeline-patterns'],
    rules: ['Idempotent backfills, schema contracts, DLQ & grain parity checks'],
  },
  {
    id: 'performance',
    re: /\b(perf|performance|latency|optimize|cache|bundle\s+size|p95|p99|bottleneck|profile)\b/i,
    skills: ['senior-performance-engineer', 'performance-engineering'],
    rules: ['Measure/profile baseline first; verify target latency/token delta'],
  },
  {
    id: 'refactor',
    re: /\b(refactor|legacy|monorepo|cleanup|deprecate|dead\s+code|callers)\b/i,
    skills: ['principal-staff-engineer', 'ponytail-lean-engineering'],
    rules: ['Grep callers first; minimal surgical diff preserving edge-case checks'],
  },
  {
    id: 'architecture',
    re: /\b(architect|architecture|microservice|monolith|system\s+design|adr|scale|ddd|hexagonal)\b/i,
    skills: ['senior-architect', 'system-design-patterns'],
    rules: ['Default modular monolith + single relational DB; log ADRs in DECISIONS.md'],
  },
  {
    id: 'git_ship',
    re: /\b(git|branch|rebase|merge|commit|release|tag|pull\s+request|ship|launch|changelog)\b/i,
    skills: ['git-workflow', 'shipping-protocol'],
    rules: ['Green tests & clean staged diff before commit/release; never force-push main'],
  },
];

let cachedValidSet = null;
let cachedIndexRoot = null;

function loadValidSkillSet(rootDir) {
  if (!rootDir) return null;
  if (cachedValidSet && cachedIndexRoot === rootDir) return cachedValidSet;
  const idxPath = path.join(rootDir, 'skills-index.json');
  if (!fs.existsSync(idxPath)) return null;
  try {
    const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
    cachedValidSet = new Set((idx.skills || []).map((x) => x.name));
    cachedIndexRoot = rootDir;
    return cachedValidSet;
  } catch {
    return null;
  }
}

function stripSlashCommands(text) {
  return String(text || '').replace(SLASH_CMD_RE, ' ').replace(/\s+/g, ' ').trim();
}

function matchDomains(text) {
  const hits = [];
  for (const rule of DOMAIN_RULES) {
    if (rule.re.test(text)) hits.push(rule);
  }
  return hits;
}

function formatDirective(result, options = {}) {
  if (result.skip) return '';
  const maxChars = Number(options.maxChars || (options.isSubagent ? 520 : 320));
  const skillRefs = result.skills.join(', ');
  const header = options.isSubagent
    ? `[SUBAGENT ROUTE — ${result.tier}] Skills: ${skillRefs}`
    : `[ROUTE — ${result.tier}${result.workflow ? ` | ${result.workflow}` : ''}] Skills: ${skillRefs}`;

  const lines = [header];
  for (const rule of result.rules.slice(0, options.isSubagent ? 3 : 2)) {
    const candidate = `- ${rule}`;
    if (lines.join('\n').length + candidate.length + 1 <= maxChars) {
      lines.push(candidate);
    }
  }
  return lines.join('\n');
}

function classifyAndRoute(prompt = '', options = {}) {
  const raw = String(prompt || '').trim();
  const isSubagent = Boolean(options.isSubagent);
  const roleHint = String(options.role || '').trim();
  const cleaned = stripSlashCommands(raw);
  const combined = roleHint ? `${roleHint} ${cleaned}`.trim() : cleaned;

  const emptyResult = (tier) => ({
    tier,
    skip: true,
    workflow: null,
    skills: [],
    rules: [],
    compactDirective: '',
  });

  if (!combined || (!isSubagent && (combined.length < 8 || TRIVIAL_RE.test(combined)))) {
    return emptyResult('TRIVIAL');
  }

  if (!isSubagent && ANALYTICS_RE.test(combined) && !ACTION_VERB_RE.test(combined)) {
    return emptyResult('ANALYTICS');
  }

  if (!isSubagent && CONCEPTUAL_RE.test(combined) && !/\b(fix|edit|write|implement|refactor|create|build|patch|debug|add)\b/i.test(combined)) {
    const res = {
      tier: 'CONCEPTUAL_QA',
      skip: false,
      workflow: null,
      skills: ['anti-hallucination'],
      rules: ['Answer directly with VERIFIED/BELIEVED/UNKNOWN; no invented APIs'],
      compactDirective: '',
    };
    res.compactDirective = formatDirective(res, { ...options, maxChars: 180 });
    return res;
  }

  if (!isSubagent && META_RESEARCH_RE.test(combined)) {
    const res = {
      tier: 'META_RESEARCH',
      skip: false,
      workflow: 'workflows/research-protocol.md',
      skills: ['research-protocol', 'evidence-based-reasoning'],
      rules: ['Cite primary sources & verified numbers; state gaps explicitly'],
      compactDirective: '',
    };
    res.compactDirective = formatDirective(res, { ...options, maxChars: 240 });
    return res;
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
    pushRule('Stabilize/rollback FIRST before refactoring; postmortem -> MISTAKES.md');
  } else if (!isSubagent && AUDIT_RE.test(combined)) {
    tier = 'BROWNFIELD_AUDIT';
    workflow = 'workflows/brownfield-company-audit.md';
    pushSkill('brownfield-company-audit');
    pushSkill('principal-staff-engineer');
    pushRule('Check all 8 lanes with file:line P0-P3 & failure scenarios');
  } else if (!isSubagent && COMPANY_RE.test(combined)) {
    tier = 'COMPANY';
    workflow = 'bundles/company-full-team.md';
    pushSkill('ceo-product-visionary');
    pushSkill('cto-vp-engineering');
    pushSkill('engineering-manager');
    pushRule('CEO (GOAL) -> CTO (FIRST_PLAN/ADRs) -> EM slices (CURRENT_PLAN)');
  } else if (FULL_STACK_RE.test(combined) || (hasFrontend && hasServerOrDb)) {
    tier = 'FULL_STACK';
    workflow = 'workflows/incremental-implementation.md';
    pushSkill('incremental-implementation');
    pushRule('Thin verified vertical slices across API + DB + UI + Tests');
  } else if (!isSubagent && SIMPLE_RE.test(combined) && combined.length < 160 && domainHits.length <= 1) {
    tier = 'SIMPLE';
    workflow = null;
    pushSkill('ponytail-lean-engineering');
    pushSkill('verify-before-done');
    pushRule('Minimal surgical diff; check callers; verify changed behavior');
  }

  const maxSkills = isSubagent ? 3 : 4;
  for (const hit of domainHits) {
    if (skills.length < maxSkills && hit.skills[0]) pushSkill(hit.skills[0]);
    for (const r of hit.rules) {
      if (rules.length < 3) pushRule(r);
    }
  }
  for (const hit of domainHits) {
    for (const s of hit.skills.slice(1)) {
      if (skills.length < maxSkills) pushSkill(s);
    }
  }

  if (skills.length === 0) {
    tier = isSubagent ? 'SPECIALIST' : 'GENERAL';
    pushSkill('strict-skill-gate');
    pushSkill('ponytail-lean-engineering');
    pushRule('Read target lines & manifests first; minimal diff; verify before done');
  }

  const validSet = loadValidSkillSet(options.rootDir);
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

module.exports = { classifyAndRoute, stripSlashCommands, DOMAIN_RULES };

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
    console.log(`[${res.tier}] No skill overhead needed.`);
  } else {
    console.log(res.compactDirective);
  }
}
