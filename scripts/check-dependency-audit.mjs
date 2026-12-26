import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SEVERITY_KEYS = ['info', 'low', 'moderate', 'high', 'critical', 'total'];
const SEVERITY_RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Active dated exceptions (currently empty: zero active waivers under PB-MAINT-01).
 * Each entry must have: { package, maxSeverity: 'low'|'moderate', expiresOn: 'YYYY-MM-DD', reason, trackingId? }
 */
export const ACTIVE_AUDIT_EXCEPTIONS = Object.freeze([]);

function validateAuditObject(payload, label) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error(`${label}: npm audit payload must be a JSON object (fail-closed)`);
  }
  if (payload.error) {
    const summary =
      typeof payload.error === 'object' && payload.error !== null
        ? payload.error.summary || payload.error.code || JSON.stringify(payload.error)
        : String(payload.error);
    throw new Error(`${label}: npm audit returned an error payload (fail-closed): ${summary}`);
  }
  const vulns = payload.metadata?.vulnerabilities;
  if (!vulns || typeof vulns !== 'object' || Array.isArray(vulns)) {
    throw new Error(`${label}: npm audit payload missing metadata.vulnerabilities (fail-closed)`);
  }

  const counts = {};
  for (const key of SEVERITY_KEYS) {
    const value = vulns[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new Error(
        `${label}: metadata.vulnerabilities.${key} must be a non-negative integer (got ${JSON.stringify(value)})`
      );
    }
    counts[key] = value;
  }

  const summed = counts.info + counts.low + counts.moderate + counts.high + counts.critical;
  if (counts.total < summed) {
    throw new Error(
      `${label}: inconsistent metadata.vulnerabilities.total (${counts.total}) < sum of severities (${summed})`
    );
  }

  return {
    counts,
    vulnerabilities:
      payload.vulnerabilities && typeof payload.vulnerabilities === 'object' && !Array.isArray(payload.vulnerabilities)
        ? payload.vulnerabilities
        : {}
  };
}

/**
 * Parses and strictly validates raw `npm audit --json` stdout (fail-closed).
 */
export function parseAuditPayload(raw, label = 'audit') {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new Error(`${label}: npm audit produced empty output (fail-closed)`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const snippet = raw.trim().slice(0, 120).replace(/\s+/g, ' ');
    throw new Error(
      `${label}: npm audit produced non-JSON output (fail-closed): ${err instanceof Error ? err.message : String(err)} (starts with: ${JSON.stringify(snippet)})`
    );
  }
  return validateAuditObject(parsed, label);
}

function isExceptionValidFor(exception, pkgName, severity, now) {
  if (!exception || typeof exception !== 'object') return { ok: false, reason: 'malformed exception' };
  if (exception.package !== pkgName) return { ok: false, reason: 'package mismatch' };
  if (exception.maxSeverity !== 'low' && exception.maxSeverity !== 'moderate') {
    return { ok: false, reason: `invalid maxSeverity '${exception.maxSeverity}' (only low/moderate may be waived)` };
  }
  const sevRank = SEVERITY_RANK[severity] ?? 99;
  if (sevRank > SEVERITY_RANK[exception.maxSeverity]) {
    return { ok: false, reason: `severity '${severity}' exceeds maxSeverity '${exception.maxSeverity}'` };
  }
  if (typeof exception.expiresOn !== 'string' || !ISO_DATE_RE.test(exception.expiresOn)) {
    return { ok: false, reason: `invalid expiresOn '${exception.expiresOn}'` };
  }
  const expiryEndMs = Date.parse(`${exception.expiresOn}T23:59:59.999Z`);
  if (Number.isNaN(expiryEndMs)) {
    return { ok: false, reason: `unparseable expiresOn '${exception.expiresOn}'` };
  }
  if (now.getTime() > expiryEndMs) {
    return { ok: false, reason: `exception for '${pkgName}' expired on ${exception.expiresOn}` };
  }
  return { ok: true };
}

/**
 * Evaluates a parsed or raw `npm audit --json` payload against policy.
 * Always fails closed on malformed input or policy violations.
 */
export function evaluateAuditJson(rawOrObject, options = {}) {
  const mode = options.mode === 'prod' ? 'prod' : 'full';
  const label = options.label ?? (mode === 'prod' ? 'prod-audit' : 'full-audit');
  const exceptions = Array.isArray(options.exceptions) ? options.exceptions : ACTIVE_AUDIT_EXCEPTIONS;
  const now = options.now instanceof Date ? options.now : new Date();

  let parsed;
  try {
    parsed = typeof rawOrObject === 'string'
      ? parseAuditPayload(rawOrObject, label)
      : validateAuditObject(rawOrObject, label);
  } catch (err) {
    return {
      valid: false,
      mode,
      counts: null,
      waived: [],
      errors: [err instanceof Error ? err.message : String(err)]
    };
  }

  const { counts, vulnerabilities } = parsed;
  const errors = [];
  const waived = [];

  if (mode === 'prod') {
    if (counts.total > 0 || counts.info + counts.low + counts.moderate + counts.high + counts.critical > 0) {
      errors.push(
        `${label}: production dependencies must have 0 vulnerabilities (found total=${counts.total}: ` +
          `${counts.critical} critical, ${counts.high} high, ${counts.moderate} moderate, ${counts.low} low, ${counts.info} info)`
      );
    }
    return { valid: errors.length === 0, mode, counts, waived, errors };
  }

  // Full lockfile evaluation
  if (counts.critical > 0 || counts.high > 0) {
    errors.push(
      `${label}: high/critical vulnerabilities are forbidden (found ${counts.critical} critical, ${counts.high} high)`
    );
  }

  const nonZeroModerateOrLow = counts.moderate + counts.low + counts.info;
  if (nonZeroModerateOrLow > 0) {
    const entries = Object.entries(vulnerabilities);
    if (entries.length === 0) {
      errors.push(
        `${label}: found ${counts.moderate} moderate / ${counts.low} low / ${counts.info} info vulnerabilities ` +
          `without advisory details in payload (fail-closed)`
      );
    } else {
      let accounted = 0;
      for (const [pkgName, info] of entries) {
        const severity = typeof info?.severity === 'string' ? info.severity.toLowerCase() : 'unknown';
        if (severity === 'critical' || severity === 'high') {
          continue; // already failed above
        }
        accounted += 1;
        const matching = exceptions.filter((e) => e?.package === pkgName);
        if (matching.length === 0) {
          errors.push(`${label}: unexempted ${severity} vulnerability in '${pkgName}'`);
          continue;
        }
        const results = matching.map((ex) => ({ ex, check: isExceptionValidFor(ex, pkgName, severity, now) }));
        const validMatch = results.find((r) => r.check.ok);
        if (validMatch) {
          waived.push({ package: pkgName, severity, expiresOn: validMatch.ex.expiresOn, reason: validMatch.ex.reason });
        } else {
          errors.push(
            `${label}: ${severity} vulnerability in '${pkgName}' not covered by a valid exception (${results.map((r) => r.check.reason).join('; ')})`
          );
        }
      }
      if (accounted < nonZeroModerateOrLow) {
        errors.push(
          `${label}: metadata reports ${nonZeroModerateOrLow} moderate/low/info findings but vulnerabilities map only lists ${accounted} (fail-closed)`
        );
      }
    }
  }

  return { valid: errors.length === 0, mode, counts, waived, errors };
}

/**
 * Invokes `npm audit ...` cross-platform without hitting Windows Node 24 `.cmd` EINVAL issues.
 */
export function runNpmAudit(args, cwd = process.cwd()) {
  const npmExecPath = process.env.npm_execpath;
  let result;

  if (npmExecPath && /\.(c|m)?js$/i.test(npmExecPath) && existsSync(npmExecPath)) {
    result = spawnSync(process.execPath, [npmExecPath, ...args], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024
    });
  } else if (process.platform === 'win32') {
    const bundledNpmCli = join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (existsSync(bundledNpmCli)) {
      result = spawnSync(process.execPath, [bundledNpmCli, ...args], {
        cwd,
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024
      });
    } else {
      result = spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm', ...args], {
        cwd,
        encoding: 'utf8',
        maxBuffer: 20 * 1024 * 1024
      });
    }
  } else {
    result = spawnSync('npm', args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 20 * 1024 * 1024
    });
  }

  if (result.error) {
    throw new Error(`Failed to execute npm ${args.join(' ')}: ${result.error.message}`);
  }

  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? ''
  };
}

/**
 * Executes both production (`--omit=dev`) and full lockfile audit gates.
 * Writes evidence JSON before evaluation when `evidenceDir` is specified.
 */
export function runAuditGate(options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const evidenceDir = options.evidenceDir;
  const exceptions = options.exceptions ?? ACTIVE_AUDIT_EXCEPTIONS;
  const now = options.now ?? new Date();
  const execAudit = options.runAudit ?? runNpmAudit;

  const prodExec = options.prodFile
    ? { status: 0, stdout: readFileSync(options.prodFile, 'utf8'), stderr: '' }
    : execAudit(['audit', '--package-lock-only', '--omit=dev', '--json'], cwd);

  const fullExec = options.fullFile
    ? { status: 0, stdout: readFileSync(options.fullFile, 'utf8'), stderr: '' }
    : execAudit(['audit', '--package-lock-only', '--json'], cwd);

  if (evidenceDir) {
    mkdirSync(evidenceDir, { recursive: true });
    writeFileSync(join(evidenceDir, 'npm-audit-prod.json'), prodExec.stdout || '', 'utf8');
    writeFileSync(join(evidenceDir, 'npm-audit-full.json'), fullExec.stdout || '', 'utf8');
  }

  const prod = evaluateAuditJson(prodExec.stdout, { mode: 'prod', label: 'prod-audit', exceptions, now });
  const full = evaluateAuditJson(fullExec.stdout, { mode: 'full', label: 'full-audit', exceptions, now });

  const errors = [...prod.errors, ...full.errors];

  // Fail closed if npm exited non-zero despite reporting 0 vulnerabilities (e.g. unexpected crash)
  if (prod.valid && prodExec.status !== 0 && prod.counts?.total === 0) {
    errors.push(`prod-audit: npm audit exited with status ${prodExec.status} despite reporting 0 vulnerabilities (fail-closed)`);
  }
  if (full.valid && fullExec.status !== 0 && full.counts?.total === 0) {
    errors.push(`full-audit: npm audit exited with status ${fullExec.status} despite reporting 0 vulnerabilities (fail-closed)`);
  }

  return {
    valid: errors.length === 0,
    prod,
    full,
    errors
  };
}

function parseCliArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--evidence-dir' && argv[i + 1]) {
      out.evidenceDir = argv[++i];
    } else if (arg === '--prod-file' && argv[i + 1]) {
      out.prodFile = argv[++i];
    } else if (arg === '--full-file' && argv[i + 1]) {
      out.fullFile = argv[++i];
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  return out;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    const cli = parseCliArgs(process.argv.slice(2));
    const result = runAuditGate(cli);
    if (!result.valid) {
      console.error('Dependency audit gate FAILED:');
      for (const err of result.errors) {
        console.error(`  - ${err}`);
      }
      process.exitCode = 1;
    } else {
      const p = result.prod.counts;
      const f = result.full.counts;
      console.log(
        `Dependency audit gate OK — prod: ${p.total} (${p.critical}C/${p.high}H/${p.moderate}M/${p.low}L), ` +
          `full: ${f.total} (${f.critical}C/${f.high}H/${f.moderate}M/${f.low}L)`
      );
    }
  } catch (err) {
    console.error(`Dependency audit gate FAILED: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}
