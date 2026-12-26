import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, Server } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { Ensure, isLessThan } from '@serenity-js/assertions';
import { actorCalled, Cast, engage, Question } from '@serenity-js/core';
import { escapeHtml, safeGitHubRunUrl } from '../../perf/src/summary-helpers';
import { KANBAN_BOARD_FILE } from '../../src/quality/pages-evidence';
import { assertNoLoginCredentialLeak, EXPECTED_REST_CROSS_CHECK_PATTERNS, findLoginCredentialLeaks } from '../../src/quality/report-integrity';

const ROOT = resolve(process.cwd());
const localRequire = createRequire(join(ROOT, 'package.json'));
const TSX_IMPORT_URL = pathToFileURL(localRequire.resolve('tsx')).href;

const VALID_SHA = '1234567890abcdef1234567890abcdef12345678';

const STYLE_03_EXPECTED_SCENARIOS = [
  'transfers $50 from Checking to Savings and the UI confirms it',
  'Direct API transfer requests handles a successful transfer request',
  'Direct API transfer requests rejects invalid transfer requests rejects an unknown source account',
  'Direct API transfer requests rejects invalid transfer requests rejects an unknown destination account',
  'Direct API transfer requests rejects invalid transfer requests rejects a missing source account',
  'Direct API transfer requests rejects invalid transfer requests rejects a non-numeric source account',
  'Direct API transfer requests rejects invalid transfer requests rejects a non-numeric amount',
  'Direct API transfer requests rejects invalid transfer requests rejects a missing amount',
  'Direct API transfer requests observed acceptance (assert-as-observed) accepts a negative amount, moving money in reverse',
  'Direct API transfer requests observed acceptance (assert-as-observed) accepts a transfer to the same account',
  'Direct API transfer requests observed acceptance (assert-as-observed) accepts an overdraft beyond the available balance',
  'Transaction history validation contains a debit entry for the source account after a transfer'
];

function runTsScript(
  relativeScript: string,
  cwd: string,
  args: string[] = [],
  extraEnv: Record<string, string | undefined> = {}
) {
  return spawnSync(process.execPath, ['--import', TSX_IMPORT_URL, join(ROOT, relativeScript), ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...extraEnv }
  });
}

function runTsScriptAsync(
  relativeScript: string,
  cwd: string,
  args: string[] = [],
  extraEnv: Record<string, string | undefined> = {}
): Promise<{ status: number | null; stdout: string; stderr: string }> {
  return new Promise((resolveResult, reject) => {
    const child = spawn(process.execPath, ['--import', TSX_IMPORT_URL, join(ROOT, relativeScript), ...args], {
      cwd,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderr += chunk;
    });
    child.once('error', reject);
    child.once('close', (status) => resolveResult({ status, stdout, stderr }));
  });
}

function makeTempDir(t: test.TestContext, prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function listenOnLoopback(server: Server): Promise<number> {
  return new Promise((resolvePort, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Expected TCP address'));
        return;
      }
      resolvePort(address.port);
    });
  });
}

// ── scripts/check-tags.ts (residual R-02) ────────────────────────────────────

test('MUST-FAIL (check-tags.ts): missing features/ui, empty features/ui, and ENOTDIR all exit 1', (t) => {
  const apiFeature = `
@api
Feature: API smoke
  @smoke
  Scenario: One
    Given ok
  @smoke
  Scenario: Two
    Given ok
`;

  // (1) features/ui missing
  const missingUi = makeTempDir(t, 'pb-tags-missing-');
  mkdirSync(join(missingUi, 'features', 'api'), { recursive: true });
  writeFileSync(join(missingUi, 'features', 'api', 'a.feature'), apiFeature, 'utf8');
  const r1 = runTsScript('scripts/check-tags.ts', missingUi);
  assert.equal(r1.status, 1, `Expected exit 1, got ${r1.status}`);
  assert.match(r1.stderr, /features\/ui/);

  // (2) features/ui empty
  const emptyUi = makeTempDir(t, 'pb-tags-empty-');
  mkdirSync(join(emptyUi, 'features', 'api'), { recursive: true });
  mkdirSync(join(emptyUi, 'features', 'ui'), { recursive: true });
  writeFileSync(join(emptyUi, 'features', 'api', 'a.feature'), apiFeature, 'utf8');
  const r2 = runTsScript('scripts/check-tags.ts', emptyUi);
  assert.equal(r2.status, 1, `Expected exit 1, got ${r2.status}`);
  assert.match(r2.stderr, /features\/ui/);

  // (3) non-ENOENT error (ENOTDIR: regular file placed where features/ui directory is expected)
  const notDirUi = makeTempDir(t, 'pb-tags-enotdir-');
  mkdirSync(join(notDirUi, 'features', 'api'), { recursive: true });
  writeFileSync(join(notDirUi, 'features', 'api', 'a.feature'), apiFeature, 'utf8');
  writeFileSync(join(notDirUi, 'features', 'ui'), 'not a directory', 'utf8');
  const r3 = runTsScript('scripts/check-tags.ts', notDirUi);
  assert.equal(r3.status, 1, `Expected exit 1, got ${r3.status}`);
  assert.match(r3.stderr, /Failed to read feature directory 'features\/ui'/);
});

// ── scripts/check-report.ts (Next Step 6) ────────────────────────────────────

test('MUST-FAIL (check-report.ts): empty serenity dir, zero UI features, and missing/small index.html under CI=true all exit 1', (t) => {
  const uiFeature = `@ui\nFeature: UI\n  Scenario: UI Scenario One\n    Given ok\n`;
  const validJson = JSON.stringify({
    name: 'UI Scenario One',
    result: 'SUCCESS',
    testSteps: [
      {
        description: 'Given checks',
        children: EXPECTED_REST_CROSS_CHECK_PATTERNS.map((p) => ({ description: p }))
      }
    ]
  });

  // (1) empty target/site/serenity
  const emptySite = makeTempDir(t, 'pb-chkrep-empty-');
  mkdirSync(join(emptySite, 'features', 'ui'), { recursive: true });
  mkdirSync(join(emptySite, 'target', 'site', 'serenity'), { recursive: true });
  writeFileSync(join(emptySite, 'features', 'ui', 'a.feature'), uiFeature, 'utf8');
  const r1 = runTsScript('scripts/check-report.ts', emptySite, [], { CI: 'true' });
  assert.equal(r1.status, 1);
  assert.match(r1.stderr, /contains no Serenity JSON artefacts/);

  // (2) zero UI feature files
  const zeroFeat = makeTempDir(t, 'pb-chkrep-zerofeat-');
  mkdirSync(join(zeroFeat, 'features', 'ui'), { recursive: true });
  mkdirSync(join(zeroFeat, 'target', 'site', 'serenity'), { recursive: true });
  const r2 = runTsScript('scripts/check-report.ts', zeroFeat, [], { CI: 'true' });
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /no ui scenarios found under features\/ui/);

  // (3) missing index.html with CI=true
  const missingHtml = makeTempDir(t, 'pb-chkrep-nohtml-');
  mkdirSync(join(missingHtml, 'features', 'ui'), { recursive: true });
  mkdirSync(join(missingHtml, 'target', 'site', 'serenity'), { recursive: true });
  writeFileSync(join(missingHtml, 'features', 'ui', 'a.feature'), uiFeature, 'utf8');
  writeFileSync(join(missingHtml, 'target', 'site', 'serenity', 's1.json'), validJson, 'utf8');
  const r3 = runTsScript('scripts/check-report.ts', missingHtml, [], { CI: 'true' });
  assert.equal(r3.status, 1);
  assert.match(r3.stderr, /index\.html missing/);

  // (4) <1024-byte index.html with CI=true
  writeFileSync(join(missingHtml, 'target', 'site', 'serenity', 'index.html'), '<html>tiny</html>', 'utf8');
  const r4 = runTsScript('scripts/check-report.ts', missingHtml, [], { CI: 'true' });
  assert.equal(r4.status, 1);
  assert.match(r4.stderr, /implausibly small/);
});

// ── scripts/check-style-03-report.ts (Next Step 6) ───────────────────────────

test('MUST-FAIL (check-style-03-report.ts): empty artefact dir, missing index.html, and small index.html under CI=true all exit 1', (t) => {
  // (1) empty artefact dir
  const emptyDir = makeTempDir(t, 'pb-s03-empty-');
  mkdirSync(join(emptyDir, 'test-style-03', 'target', 'site', 'serenity'), { recursive: true });
  const r1 = runTsScript('scripts/check-style-03-report.ts', emptyDir, [], { CI: 'true' });
  assert.equal(r1.status, 1);
  assert.match(r1.stderr, /contains no Serenity JSON artefacts/);

  // (2) missing index.html with all 12 valid JSONs
  const htmlDir = makeTempDir(t, 'pb-s03-html-');
  const site = join(htmlDir, 'test-style-03', 'target', 'site', 'serenity');
  mkdirSync(site, { recursive: true });
  STYLE_03_EXPECTED_SCENARIOS.forEach((name, idx) => {
    writeFileSync(join(site, `case-${idx + 1}.json`), JSON.stringify({ name, result: 'SUCCESS' }), 'utf8');
  });
  const r2 = runTsScript('scripts/check-style-03-report.ts', htmlDir, [], { CI: 'true' });
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /index\.html missing/);

  // (3) <1024-byte index.html
  writeFileSync(join(site, 'index.html'), '<html>small</html>', 'utf8');
  const r3 = runTsScript('scripts/check-style-03-report.ts', htmlDir, [], { CI: 'true' });
  assert.equal(r3.status, 1);
  assert.match(r3.stderr, /implausibly small/);

  // (4) R-03 credential leak: plaintext AND base64-encoded /parabank/services/bank/login/john/demo rejected
  writeFileSync(join(site, 'index.html'), `<!doctype html><html><body>${'ok '.repeat(500)}</body></html>`, 'utf8');
  const rClean = runTsScript('scripts/check-style-03-report.ts', htmlDir, [], { CI: 'true' });
  assert.equal(rClean.status, 0, `Expected clean style-03 report to pass, stderr: ${rClean.stderr}`);

  const leakJsonPath = join(site, 'case-1.json');
  writeFileSync(
    leakJsonPath,
    JSON.stringify({
      name: STYLE_03_EXPECTED_SCENARIOS[0],
      result: 'SUCCESS',
      testSteps: [{ description: "John sends GET to '/parabank/services/bank/login/john/demo'" }]
    }),
    'utf8'
  );
  const rLeak = runTsScript('scripts/check-style-03-report.ts', htmlDir, [], { CI: 'true' });
  assert.equal(rLeak.status, 1);
  assert.match(rLeak.stderr, /plaintext \/parabank\/services\/bank\/login\/<user>\/<pass> URL detected/);
  assert.throws(() => assertNoLoginCredentialLeak(site), /credential-leak check failed/);

  // Base64-encoded HTTPRequestResponse artefact payload leak is also caught
  const encodedUrl = Buffer.from('{"request":{"url":"http://localhost:8090/parabank/services/bank/login/john/demo"}}').toString('base64');
  writeFileSync(
    leakJsonPath,
    JSON.stringify({
      name: STYLE_03_EXPECTED_SCENARIOS[0],
      result: 'SUCCESS',
      reportData: [{ contents: encodedUrl }]
    }),
    'utf8'
  );
  const b64Leaks = findLoginCredentialLeaks(site);
  assert.ok(b64Leaks.some((l) => /base64-encoded .*\/login\/<user>\/<pass>/.test(l)));
});

// ── test-style-03 overdraft oracle negative control (R-03) ───────────────────

test('MUST-FAIL (test-style-03 overdraft oracle R-03): TheBalanceOf < 0 rejects capped $0.00 and positive $10.00 balances', async () => {
  const specSource = readFileSync(join(ROOT, 'test-style-03', 'tests', 'fund-transfer-api.spec.ts'), 'utf8');
  assert.match(
    specSource,
    /Ensure\.that\(TheBalanceOf\(idOf\('checking'\)\),\s*isLessThan\(0\)\)/,
    'test-style-03 overdraft test must assert resulting balance < 0 via TheBalanceOf(idOf("checking"))'
  );

  // Verify the Serenity expectation fails on a $0.00 capped balance or $10.00 positive balance
  // (both of which previously passed `TheBalanceChangeOf("checking") < 0`), and passes on -$1000.00.
  engage(Cast.where((actor) => actor));
  const actor = actorCalled('OracleCheck');

  for (const nonOverdraftBalance of [0, 10]) {
    const balanceQuestion = Question.about('the current balance of the account', () => nonOverdraftBalance);
    await assert.rejects(
      () => actor.attemptsTo(Ensure.that(balanceQuestion, isLessThan(0))),
      /is less than 0|Expected/i
    );
  }

  const overdraftBalance = Question.about('the current balance of the account', () => -1000);
  await assert.doesNotReject(() => actor.attemptsTo(Ensure.that(overdraftBalance, isLessThan(0))));
});

// ── scripts/prepare-pages-report.ts & check-pages-report.ts (Next Step 6) ────

function seedPagesRepo(root: string, scenarioCount = 8) {
  const reportDir = join(root, 'target', 'site', 'serenity');
  const featureDir = join(root, 'features', 'ui');
  mkdirSync(reportDir, { recursive: true });
  mkdirSync(featureDir, { recursive: true });

  const scenarios = Array.from({ length: scenarioCount }, (_, i) => `Scenario ${i + 1}`);
  writeFileSync(
    join(reportDir, 'index.html'),
    `<!doctype html><html><body>${'serenity '.repeat(150)}</body></html>`,
    'utf8'
  );
  scenarios.forEach((name, i) => {
    writeFileSync(join(reportDir, `s-${i + 1}.json`), JSON.stringify({ name, result: 'SUCCESS' }), 'utf8');
  });
  writeFileSync(
    join(featureDir, 'ui.feature'),
    `Feature: UI\n${scenarios.map((s) => `  Scenario: ${s}\n    Given ok`).join('\n')}\n`,
    'utf8'
  );
  writeFileSync(
    join(root, KANBAN_BOARD_FILE),
    `<!doctype html><html><body>${'kanban '.repeat(200)}</body></html>`,
    'utf8'
  );
}

test('MUST-FAIL (prepare-pages-report.ts & check-pages-report.ts): missing/short ref, invalid JSON, malformed evidence.json, 7 scenarios, and javascript: URI all exit 1', (t) => {
  // (1) missing --source-ref
  const base = makeTempDir(t, 'pb-pages-cli-');
  seedPagesRepo(base, 8);
  const noRefPrep = runTsScript('scripts/prepare-pages-report.ts', base, []);
  assert.notEqual(noRefPrep.status, 0);
  assert.match(noRefPrep.stderr, /missing required --source-ref/);

  const noRefChk = runTsScript('scripts/check-pages-report.ts', base, []);
  assert.notEqual(noRefChk.status, 0);
  assert.match(noRefChk.stderr, /missing required --source-ref/);

  // (2) short / non-hex --source-ref
  const shortRef = runTsScript('scripts/prepare-pages-report.ts', base, ['--source-ref', 'abc1234']);
  assert.notEqual(shortRef.status, 0);
  assert.match(shortRef.stderr, /40-character Git commit SHA/);

  const nonHexRef = runTsScript('scripts/check-pages-report.ts', base, ['--source-ref', 'z'.repeat(40)]);
  assert.notEqual(nonHexRef.status, 0);
  assert.match(nonHexRef.stderr, /40-character Git commit SHA/);

  // (3) invalid Serenity JSON
  const badJsonRepo = makeTempDir(t, 'pb-pages-badjson-');
  seedPagesRepo(badJsonRepo, 8);
  writeFileSync(join(badJsonRepo, 'target', 'site', 'serenity', 'broken.json'), '{not-json', 'utf8');
  const rBadJson = runTsScript('scripts/prepare-pages-report.ts', badJsonRepo, ['--source-ref', VALID_SHA]);
  assert.notEqual(rBadJson.status, 0);
  assert.match(rBadJson.stderr, /invalid Serenity JSON/);

  // (4) malformed evidence.json during check-pages-report
  const okRepo = makeTempDir(t, 'pb-pages-ok-');
  seedPagesRepo(okRepo, 8);
  const prepOk = runTsScript('scripts/prepare-pages-report.ts', okRepo, ['--source-ref', VALID_SHA]);
  assert.equal(prepOk.status, 0, `Expected prepare-pages-report to pass, stderr: ${prepOk.stderr}`);

  writeFileSync(join(okRepo, 'target', 'pages', 'evidence.json'), '{corrupt', 'utf8');
  const rBadEvidence = runTsScript('scripts/check-pages-report.ts', okRepo, ['--source-ref', VALID_SHA]);
  assert.notEqual(rBadEvidence.status, 0);
  assert.match(rBadEvidence.stderr, /invalid evidence metadata/);

  // (5) 7 instead of 8 UI scenarios
  const sevenRepo = makeTempDir(t, 'pb-pages-seven-');
  seedPagesRepo(sevenRepo, 7);
  const rSeven = runTsScript('scripts/prepare-pages-report.ts', sevenRepo, ['--source-ref', VALID_SHA]);
  assert.notEqual(rSeven.status, 0);
  assert.match(rSeven.stderr, /expected 8 UI scenarios, found 7/);

  // (6) href="javascript:alert(1)" inside perf/index.html
  const jsUriRepo = makeTempDir(t, 'pb-pages-jsuri-');
  seedPagesRepo(jsUriRepo, 8);
  mkdirSync(join(jsUriRepo, 'perf', 'report'), { recursive: true });
  writeFileSync(
    join(jsUriRepo, 'perf', 'report', 'index.html'),
    '<!doctype html><html><body><a href="javascript:alert(1)">bad</a></body></html>',
    'utf8'
  );
  writeFileSync(
    join(jsUriRepo, 'perf', 'report', 'perf-summary.json'),
    JSON.stringify({ metrics: {}, provenance: { generatedAt: new Date().toISOString(), sourceRef: VALID_SHA } }),
    'utf8'
  );
  const rJsUri = runTsScript('scripts/prepare-pages-report.ts', jsUriRepo, ['--source-ref', VALID_SHA]);
  assert.notEqual(rJsUri.status, 0);
  assert.match(rJsUri.stderr, /forbidden javascript: URI/);
});

// ── perf/src/summary-helpers.ts (parabank-load.ts R-04) ──────────────────────

test('MUST-FAIL / HARDENING (parabank-load.ts R-04): escapeHtml encodes quotes and safeGitHubRunUrl rejects unsafe URLs', () => {
  assert.equal(safeGitHubRunUrl('javascript:alert(1)'), '');
  assert.equal(safeGitHubRunUrl('http://example.com/run'), '');
  assert.equal(safeGitHubRunUrl('http://github.com/org/repo/actions/runs/1'), '');
  assert.equal(safeGitHubRunUrl('https://github.com/org/repo/actions/runs/1" onclick="x'), '');
  assert.equal(safeGitHubRunUrl("https://github.com/org/repo/actions/runs/1' onclick='x"), '');
  assert.equal(
    safeGitHubRunUrl('https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42'),
    'https://github.com/GBrooks1970/parabank-bank-automation/actions/runs/42'
  );

  assert.equal(
    escapeHtml(`a&b<c>d"e'f`),
    'a&amp;b&lt;c&gt;d&quot;e&#39;f'
  );
});

// ── scripts/smoke-safety.mjs (R-07, Next Step 6) ─────────────────────────────

test('MUST-FAIL (smoke-safety.mjs): HTTP 500, empty accounts [], stalled body deadline, and non-loopback URL all exit non-zero', async (t) => {
  // (4) Non-loopback URL fails fast before any network call
  const remoteRes = runTsScript('scripts/smoke-safety.mjs', ROOT, [], {
    PARABANK_URL: 'https://parabank.parasoft.com'
  });
  assert.notEqual(remoteRes.status, 0);
  assert.match(`${remoteRes.stdout}\n${remoteRes.stderr}`, /refuses|loopback|local SUT/i);

  let mode: 'http500' | 'emptyAccounts' | 'stalledBody' = 'http500';
  const server = createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/parabank/services/bank/initializeDB') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.url === '/parabank/services/bank/customers/12212/accounts') {
      if (mode === 'http500') {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Error');
        return;
      }
      if (mode === 'emptyAccounts') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('[]');
        return;
      }
      if (mode === 'stalledBody') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.write('[{"id": 12345'); // intentionally never ends so res.json() hits deadline
        return;
      }
    }
    res.writeHead(404);
    res.end();
  });

  const port = await listenOnLoopback(server);
  t.after(() => {
    server.closeAllConnections?.();
    server.close();
  });
  const baseUrl = `http://127.0.0.1:${port}`;

  // (1) HTTP 500 on /accounts
  mode = 'http500';
  const r500 = await runTsScriptAsync('scripts/smoke-safety.mjs', ROOT, [], {
    PARABANK_URL: baseUrl,
    PARABANK_SMOKE_TIMEOUT_MS: '2000'
  });
  assert.notEqual(r500.status, 0);
  assert.match(r500.stderr, /accounts snapshot → HTTP 500/);

  // (2) HTTP 200 with empty [] accounts
  mode = 'emptyAccounts';
  const rEmpty = await runTsScriptAsync('scripts/smoke-safety.mjs', ROOT, [], {
    PARABANK_URL: baseUrl,
    PARABANK_SMOKE_TIMEOUT_MS: '2000'
  });
  assert.notEqual(rEmpty.status, 0);
  assert.match(rEmpty.stderr, /empty or invalid list/);

  // (3) stalled response body aborts within deadline (NFR-6: res.json() inside withRequestDeadline)
  mode = 'stalledBody';
  const startMs = Date.now();
  const rStalled = await runTsScriptAsync('scripts/smoke-safety.mjs', ROOT, [], {
    PARABANK_URL: baseUrl,
    PARABANK_SMOKE_TIMEOUT_MS: '250'
  });
  const elapsedMs = Date.now() - startMs;
  assert.notEqual(rStalled.status, 0);
  assert.match(rStalled.stderr, /Request deadline exceeded/);
  assert.ok(elapsedMs < 8_000, `Expected stalled body to abort quickly within deadline, took ${elapsedMs}ms`);
});

// ── scripts/run-unit-tests.mjs (Next Step 7) ─────────────────────────────────

test('MUST-FAIL (run-unit-tests.mjs): empty tests/unit directory exits 1', (t) => {
  const emptyUnitCwd = makeTempDir(t, 'pb-empty-unit-');
  mkdirSync(join(emptyUnitCwd, 'tests', 'unit'), { recursive: true });
  const res = spawnSync(process.execPath, [join(ROOT, 'scripts', 'run-unit-tests.mjs')], {
    cwd: emptyUnitCwd,
    encoding: 'utf8'
  });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /Unit test discovery FAILED: no \*\.test\.ts files/);
});
