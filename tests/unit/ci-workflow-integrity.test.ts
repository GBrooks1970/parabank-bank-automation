import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  auditActionPins,
  auditAllWorkflowPins,
  extractJobBlocks,
  verifyCiWorkflow,
  verifyDependencyAuditWorkflow,
  assertCiWorkflowIntegrity
} from '../../src/quality/ci-workflow-integrity.js';

const WORKFLOWS_DIR = join(process.cwd(), '.github', 'workflows');
const CI_PATH = join(WORKFLOWS_DIR, 'ci.yml');
const AUDIT_PATH = join(WORKFLOWS_DIR, 'dependency-audit.yml');
const PERF_PATH = join(WORKFLOWS_DIR, 'perf.yml');
const PIN_DRIFT_PATH = join(WORKFLOWS_DIR, 'pin-drift.yml');

test('ci.yml passes full workflow integrity check (branch-conditional concurrency, read-only checkouts, timeouts, gates)', () => {
  const content = readFileSync(CI_PATH, 'utf8');
  const result = verifyCiWorkflow(content);
  assert.equal(result.valid, true, `Expected ci.yml to be valid, got: ${result.errors.join('; ')}`);
});

test('ci.yml defines static job with all required compile, test, style-06, and audit steps', () => {
  const content = readFileSync(CI_PATH, 'utf8');
  const result = verifyCiWorkflow(content);
  assert.equal(result.valid, true);

  assert.match(content, /npm run lint:tags/);
  assert.match(content, /npm run lint:kanban/);
  assert.match(content, /npm run typecheck/);
  assert.match(content, /npm run typecheck:style-02/);
  assert.match(content, /npm run typecheck:style-03/);
  assert.match(content, /npm run perf:typecheck/);
  assert.match(content, /npm run test:unit/);
  assert.match(content, /npm run check:style-06/);
  assert.match(content, /npm audit --audit-level=high --omit=optional/);
  assert.match(content, /continue-on-error:\s*true/);
});

test('dependency-audit.yml passes XPS-01 D6 structure checks', () => {
  const content = readFileSync(AUDIT_PATH, 'utf8');
  const result = verifyDependencyAuditWorkflow(content);
  assert.equal(result.valid, true, `Expected dependency-audit.yml to be valid, got: ${result.errors.join('; ')}`);
});

test('perf.yml wires --expected-ref and pin-drift.yml disables checkout credential persistence', () => {
  const perfContent = readFileSync(PERF_PATH, 'utf8');
  assert.match(
    perfContent,
    /promote-perf-snapshot\.mjs\s+downloaded-perf-summary\s+perf\/report\s+--expected-ref\s+"\$\{\{\s*github\.sha\s*\}\}"/
  );

  const pinDriftContent = readFileSync(PIN_DRIFT_PATH, 'utf8');
  assert.match(pinDriftContent, /uses:\s*actions\/checkout@[0-9a-f]{40}[\s\S]*?persist-credentials:\s*false/);
});

test('extractJobBlocks parses jobs independent of declaration order (R-09)', () => {
  const content = readFileSync(CI_PATH, 'utf8');
  const jobs = extractJobBlocks(content);
  assert.deepEqual([...jobs.keys()], ['static', 'sut-boot-gate', 'deploy-pages']);

  // Reorder jobs (deploy-pages first, static last) and confirm verifyCiWorkflow still passes.
  const prefix = content.slice(0, content.indexOf('jobs:'));
  const reordered = `${prefix}jobs:\n  deploy-pages:\n${jobs.get('deploy-pages')}\n  sut-boot-gate:\n${jobs.get('sut-boot-gate')}\n  static:\n${jobs.get('static')}\n`;
  const result = verifyCiWorkflow(reordered);
  assert.equal(result.valid, true, `Expected reordered ci.yml to remain valid, got: ${result.errors.join('; ')}`);
});

test('architecture guard: every external action across all 4 workflows is pinned by 40-char SHA with version comment', () => {
  const result = auditAllWorkflowPins(WORKFLOWS_DIR);
  assert.equal(
    result.valid,
    true,
    `Workflow action pin audit failed:\n${result.errors.map((e) => `  - ${e}`).join('\n')}`
  );
  assert.ok(result.pins.length >= 10, `Expected at least 10 action pins across 4 workflows, found ${result.pins.length}`);
});

test('MUST-FAIL (R-01): verifyCiWorkflow rejects unconditional true/false top-level cancel-in-progress and missing concurrency', () => {
  const validContent = readFileSync(CI_PATH, 'utf8');

  const missingConcurrency = validContent.replace(
    /concurrency:\r?\n\s+group:[^\r\n]+\r?\n\s+cancel-in-progress:[^\r\n]+\r?\n/,
    ''
  );
  const r1 = verifyCiWorkflow(missingConcurrency);
  assert.equal(r1.valid, false);
  assert.ok(r1.errors.some((e) => e.includes('concurrency group')));

  const unconditionalTrue = validContent.replace(
    "cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}",
    'cancel-in-progress: true'
  );
  const r2 = verifyCiWorkflow(unconditionalTrue);
  assert.equal(r2.valid, false);
  assert.ok(r2.errors.some((e) => e.includes("github.ref != 'refs/heads/main'")));

  const unconditionalFalse = validContent.replace(
    "cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}",
    'cancel-in-progress: false'
  );
  const r3 = verifyCiWorkflow(unconditionalFalse);
  assert.equal(r3.valid, false);
  assert.ok(r3.errors.some((e) => e.includes("github.ref != 'refs/heads/main'")));
});

test('MUST-FAIL (R-01): verifyCiWorkflow rejects dropped deploy-pages cancel-in-progress: false, persist-credentials: false, or timeout-minutes', () => {
  const validContent = readFileSync(CI_PATH, 'utf8');

  const droppedPagesNoCancel = validContent.replace(/cancel-in-progress:\s*false/, 'cancel-in-progress: true');
  const rPages = verifyCiWorkflow(droppedPagesNoCancel);
  assert.equal(rPages.valid, false);
  assert.ok(rPages.errors.some((e) => e.includes("deploy-pages job missing 'cancel-in-progress: false'")));

  const droppedPersist = validContent.replace(/\s+with:\r?\n\s+persist-credentials:\s*false/, '');
  const rPersist = verifyCiWorkflow(droppedPersist);
  assert.equal(rPersist.valid, false);
  assert.ok(rPersist.errors.some((e) => e.includes("persist-credentials: false")));

  const droppedTimeout = validContent.replace(/^\s+timeout-minutes:\s*10\r?\n/m, '');
  const rTimeout = verifyCiWorkflow(droppedTimeout);
  assert.equal(rTimeout.valid, false);
  assert.ok(rTimeout.errors.some((e) => e.includes("missing 'timeout-minutes'")));
});

test('MUST-FAIL: verifyCiWorkflow rejects a static job without the Kanban drift-gate', () => {
  const validContent = readFileSync(CI_PATH, 'utf8');
  const missingGate = validContent.replace(/\s*- name: Kanban drift-gate \(P-13\)\r?\n\s+run: npm run lint:kanban\r?\n/, '\n');
  assert.notEqual(missingGate, validContent);
  const result = verifyCiWorkflow(missingGate);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("static job missing 'npm run lint:kanban'")));
});

test('MUST-FAIL: verifyCiWorkflow rejects missing needs: static on sut-boot-gate', () => {
  const validContent = readFileSync(CI_PATH, 'utf8');
  const missingNeeds = validContent.replace(/needs:\s*static\r?\n/, '');
  const result = verifyCiWorkflow(missingNeeds);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes("missing 'needs: static'")));
  assert.throws(() => assertCiWorkflowIntegrity(missingNeeds), /needs: static/);
});

test('MUST-FAIL: verifyCiWorkflow rejects blocking audit step without continue-on-error', () => {
  const validContent = readFileSync(CI_PATH, 'utf8');
  const blockingAudit = validContent.replace(/continue-on-error:\s*true\r?\n/, '');
  const result = verifyCiWorkflow(blockingAudit);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('continue-on-error: true')));
});

test('MUST-FAIL: auditActionPins rejects unpinned action tags (@v7) and missing version comments', () => {
  const fixture = `
jobs:
  test:
    steps:
      - uses: actions/checkout@v7 # v7.0.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce
`;
  const result = auditActionPins(fixture, 'test-fixture.yml');
  assert.equal(result.valid, false);
  assert.equal(result.errors.length, 2);
  assert.ok(result.errors.some((e) => e.includes("not pinned to a 40-character commit SHA (got 'v7')")));
  assert.ok(result.errors.some((e) => e.includes("lacks a human-readable release comment")));
});
