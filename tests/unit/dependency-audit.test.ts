import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  evaluateAuditJson,
  parseAuditPayload,
  runAuditGate
// @ts-ignore: untyped ESM helper script
} from '../../scripts/check-dependency-audit.mjs';

const SCRIPT_PATH = join(process.cwd(), 'scripts', 'check-dependency-audit.mjs');

function makeZeroAuditJson(): string {
  return JSON.stringify({
    auditReportVersion: 2,
    vulnerabilities: {},
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 }
    }
  });
}

test('evaluateAuditJson passes on clean zero-vulnerability prod and full payloads', () => {
  const clean = makeZeroAuditJson();
  const prod = evaluateAuditJson(clean, { mode: 'prod' });
  const full = evaluateAuditJson(clean, { mode: 'full' });

  assert.equal(prod.valid, true);
  assert.equal(prod.counts?.total, 0);
  assert.equal(full.valid, true);
  assert.equal(full.counts?.total, 0);
});

test('MUST-FAIL (1): empty stdout fails closed', () => {
  assert.throws(() => parseAuditPayload('', 'prod-audit'), /empty output/i);
  const res = evaluateAuditJson('   \n  ', { mode: 'full' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e: string) => /empty output/i.test(e)));
});

test('MUST-FAIL (2): HTML error payload fails closed', () => {
  const html = '<!doctype html><html><body>502 Bad Gateway</body></html>';
  assert.throws(() => parseAuditPayload(html, 'full-audit'), /non-JSON output/i);
  const res = evaluateAuditJson(html, { mode: 'prod' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e: string) => /non-JSON output/i.test(e)));
});

test('MUST-FAIL (3): empty object missing metadata.vulnerabilities or error object fails closed', () => {
  const missingMeta = evaluateAuditJson('{}', { mode: 'full' });
  assert.equal(missingMeta.valid, false);
  assert.ok(missingMeta.errors.some((e: string) => /missing metadata\.vulnerabilities/i.test(e)));

  const npmError = evaluateAuditJson(
    JSON.stringify({ error: { code: 'EAI_AGAIN', summary: 'registry unreachable' } }),
    { mode: 'prod' }
  );
  assert.equal(npmError.valid, false);
  assert.ok(npmError.errors.some((e: string) => /error payload/i.test(e)));
});

test('MUST-FAIL (4): prod moderate 1 fails closed (zero tolerance on production dependencies)', () => {
  const payload = JSON.stringify({
    vulnerabilities: { example: { name: 'example', severity: 'moderate' } },
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 1, high: 0, critical: 0, total: 1 }
    }
  });
  const res = evaluateAuditJson(payload, { mode: 'prod' });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e: string) => /production dependencies must have 0 vulnerabilities/i.test(e)));
});

test('MUST-FAIL (5): full high 1 or unexempted moderate 1 fails closed', () => {
  const highPayload = JSON.stringify({
    vulnerabilities: { axios: { name: 'axios', severity: 'high' } },
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 0, high: 1, critical: 0, total: 1 }
    }
  });
  const highRes = evaluateAuditJson(highPayload, { mode: 'full' });
  assert.equal(highRes.valid, false);
  assert.ok(highRes.errors.some((e: string) => /high\/critical vulnerabilities are forbidden/i.test(e)));

  const modPayload = JSON.stringify({
    vulnerabilities: { semver: { name: 'semver', severity: 'moderate' } },
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 1, high: 0, critical: 0, total: 1 }
    }
  });
  const modRes = evaluateAuditJson(modPayload, { mode: 'full' });
  assert.equal(modRes.valid, false);
  assert.ok(modRes.errors.some((e: string) => /unexempted moderate vulnerability in 'semver'/i.test(e)));
});

test('dated exception allows non-expired moderate finding and fails closed once expired', () => {
  const modPayload = JSON.stringify({
    vulnerabilities: { semver: { name: 'semver', severity: 'moderate' } },
    metadata: {
      vulnerabilities: { info: 0, low: 0, moderate: 1, high: 0, critical: 0, total: 1 }
    }
  });
  const exceptions = [
    {
      package: 'semver',
      maxSeverity: 'moderate',
      expiresOn: '2027-01-15',
      reason: 'temporary test waiver'
    }
  ];

  const active = evaluateAuditJson(modPayload, {
    mode: 'full',
    exceptions,
    now: new Date('2026-12-26T12:00:00Z')
  });
  assert.equal(active.valid, true);
  assert.equal(active.waived.length, 1);

  const expired = evaluateAuditJson(modPayload, {
    mode: 'full',
    exceptions,
    now: new Date('2027-01-16T00:00:01Z')
  });
  assert.equal(expired.valid, false);
  assert.ok(expired.errors.some((e: string) => /expired on 2027-01-15/i.test(e)));
});

test('CLI subprocess writes evidence files and fails closed on every bad fixture', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pb-audit-test-'));
  try {
    const cleanFile = join(tmp, 'clean.json');
    const emptyFile = join(tmp, 'empty.json');
    const htmlFile = join(tmp, 'html.json');
    const missingMetaFile = join(tmp, 'missing-meta.json');
    const prodModFile = join(tmp, 'prod-mod.json');
    const fullHighFile = join(tmp, 'full-high.json');
    const evidenceDir = join(tmp, 'evidence');

    writeFileSync(cleanFile, makeZeroAuditJson(), 'utf8');
    writeFileSync(emptyFile, '', 'utf8');
    writeFileSync(htmlFile, '<html>503 Service Unavailable</html>', 'utf8');
    writeFileSync(missingMetaFile, '{}', 'utf8');
    writeFileSync(
      prodModFile,
      JSON.stringify({
        vulnerabilities: { dep: { name: 'dep', severity: 'moderate' } },
        metadata: { vulnerabilities: { info: 0, low: 0, moderate: 1, high: 0, critical: 0, total: 1 } }
      }),
      'utf8'
    );
    writeFileSync(
      fullHighFile,
      JSON.stringify({
        vulnerabilities: { axios: { name: 'axios', severity: 'high' } },
        metadata: { vulnerabilities: { info: 0, low: 0, moderate: 0, high: 1, critical: 0, total: 1 } }
      }),
      'utf8'
    );

    // Positive CLI run with evidence output
    const pass = spawnSync(
      process.execPath,
      [SCRIPT_PATH, '--prod-file', cleanFile, '--full-file', cleanFile, '--evidence-dir', evidenceDir],
      { encoding: 'utf8' }
    );
    assert.equal(pass.status, 0, `Expected pass, stderr: ${pass.stderr}`);
    assert.match(pass.stdout, /Dependency audit gate OK/);
    assert.equal(readFileSync(join(evidenceDir, 'npm-audit-prod.json'), 'utf8'), makeZeroAuditJson());
    assert.equal(readFileSync(join(evidenceDir, 'npm-audit-full.json'), 'utf8'), makeZeroAuditJson());

    // Negative CLI runs
    for (const [label, prodF, fullF, expectedPattern] of [
      ['empty', emptyFile, cleanFile, /empty output/i],
      ['html', cleanFile, htmlFile, /non-JSON output/i],
      ['missing-meta', cleanFile, missingMetaFile, /missing metadata\.vulnerabilities/i],
      ['prod-moderate', prodModFile, cleanFile, /production dependencies must have 0/i],
      ['full-high', cleanFile, fullHighFile, /high\/critical vulnerabilities are forbidden/i]
    ] as const) {
      const fail = spawnSync(process.execPath, [SCRIPT_PATH, '--prod-file', prodF, '--full-file', fullF], {
        encoding: 'utf8'
      });
      assert.equal(fail.status, 1, `Expected exit 1 for ${label}, got ${fail.status}`);
      assert.match(fail.stderr, expectedPattern, `Unexpected stderr for ${label}: ${fail.stderr}`);
    }

    // Fail closed if npm exited non-zero even with 0 vulnerabilities
    const nonZeroZero = runAuditGate({
      runAudit: () => ({ status: 2, stdout: makeZeroAuditJson(), stderr: 'crash' })
    });
    assert.equal(nonZeroZero.valid, false);
    assert.ok(nonZeroZero.errors.some((e: string) => /exited with status 2/i.test(e)));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
