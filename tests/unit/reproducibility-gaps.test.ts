import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
// @ts-ignore: untyped ESM helper script
import { DEFAULT_K6_IMAGE, readK6ImagePin } from '../../scripts/run-perf.mjs';

const ROOT = typeof __dirname !== 'undefined' ? resolve(__dirname, '..', '..') : process.cwd();

test('scripts/run-perf.mjs reads K6Runner from config/container-image-pins.psd1 with no duplicate perf.yml digest (PB-3(a), D-T16-1)', () => {
  const pinsPath = join(ROOT, 'config', 'container-image-pins.psd1');
  const fromPins = readK6ImagePin(pinsPath);
  assert.equal(DEFAULT_K6_IMAGE, fromPins);
  assert.match(DEFAULT_K6_IMAGE, /^grafana\/k6:[^@\s]+@sha256:[a-f0-9]{64}$/);

  const perfYml = readFileSync(join(ROOT, '.github', 'workflows', 'perf.yml'), 'utf8');
  assert.doesNotMatch(
    perfYml,
    /^\s*K6_IMAGE:\s*grafana\/k6@/m,
    'perf.yml should consume K6Runner via run-perf.mjs / config/container-image-pins.psd1 instead of duplicating a digest'
  );

  const buildSut = readFileSync(join(ROOT, 'scripts', 'build-sut.ps1'), 'utf8');
  assert.match(
    buildSut,
    /Resolve-PinnedImage\s+-Name\s+'K6Runner'\s+-Pin\s+\$imagePins\.K6Runner/,
    'build-sut.ps1 must validate K6Runner alongside MavenBuilder and ParaBankRuntime'
  );

  // Negative control: readK6ImagePin fails closed when K6Runner is absent
  const tmp = mkdtempSync(join(tmpdir(), 'pb-k6-pin-neg-'));
  try {
    const missingK6Path = join(tmp, 'no-k6.psd1');
    writeFileSync(missingK6Path, '@{ MavenBuilder = @{ Tag = "maven:1"; Digest = "sha256:' + 'a'.repeat(64) + '" } }', 'utf8');
    assert.throws(() => readK6ImagePin(missingK6Path), /K6Runner.*missing/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('scripts/gate.ps1 all Invoke-WebRequest calls are bounded with -TimeoutSec (D-T16-2)', () => {
  const gateScript = readFileSync(join(ROOT, 'scripts', 'gate.ps1'), 'utf8');
  const lines = gateScript.split(/\r?\n/);
  const webRequests = lines
    .map((line, idx) => ({ line: line.trim(), lineNum: idx + 1 }))
    .filter((entry) => entry.line.startsWith('Invoke-WebRequest') || entry.line.includes('= Invoke-WebRequest'));

  assert.ok(webRequests.length >= 4, `Expected at least 4 Invoke-WebRequest calls, found ${webRequests.length}`);

  for (const req of webRequests) {
    assert.match(
      req.line,
      /-TimeoutSec\s+\d+/,
      `gate.ps1:${req.lineNum} probe '${req.line}' lacks explicit -TimeoutSec bound`
    );
  }
});

test('scripts/smoke-safety.mjs imports and wraps network requests with withRequestDeadline (D-T16-3)', () => {
  const scriptContent = readFileSync(join(ROOT, 'scripts', 'smoke-safety.mjs'), 'utf8');

  // Verify import of request-deadline helper
  assert.match(
    scriptContent,
    /import\s*\{\s*withRequestDeadline\s*\}\s*from\s*['"]\.\.\/src\/api\/request-deadline\.ts['"]/,
    'smoke-safety.mjs must import withRequestDeadline from src/api/request-deadline.ts'
  );

  // Verify seed() wraps initializeDB with withRequestDeadline
  assert.match(
    scriptContent,
    /withRequestDeadline\([\s\S]*?method:\s*['"]POST['"][\s\S]*?operation:\s*['"]smoke-safety initializeDB['"][\s\S]*?fetch\(`\$\{SERVICES\}\/initializeDB`/,
    'seed() must invoke withRequestDeadline for initializeDB'
  );

  // Verify readJson() wraps fetch with withRequestDeadline
  assert.match(
    scriptContent,
    /withRequestDeadline\([\s\S]*?operation:\s*`smoke-safety \$\{what\}`[\s\S]*?fetch\(`\$\{SERVICES\}\$\{path\}`/,
    'readJson() must invoke withRequestDeadline for GET requests'
  );
});

test('docker-compose.yml image tag matches build-sut.ps1 UpstreamCommit short SHA (D-T16-4)', () => {
  const composeText = readFileSync(join(ROOT, 'docker-compose.yml'), 'utf8');
  const buildSutText = readFileSync(join(ROOT, 'scripts', 'build-sut.ps1'), 'utf8');

  // Extract declared image tag from docker-compose.yml
  const composeMatch = /^\s*image:\s*parabank:([a-f0-9]+)\s*$/m.exec(composeText);
  assert.ok(composeMatch, "docker-compose.yml must declare image: parabank:<short-sha>");
  const composeTag = composeMatch[1].trim();

  // Extract UpstreamCommit default from build-sut.ps1
  const commitMatch = /\$UpstreamCommit\s*=\s*['"]([a-f0-9]{40})['"]/.exec(buildSutText);
  assert.ok(commitMatch, "build-sut.ps1 must declare default 40-char UpstreamCommit");
  const upstreamCommit = commitMatch[1].trim();
  const expectedShort = upstreamCommit.substring(0, 7);

  assert.equal(
    composeTag,
    expectedShort,
    `docker-compose.yml image tag (${composeTag}) must match build-sut.ps1 upstream commit prefix (${expectedShort})`
  );
});

test('MUST-FAIL (Next Step 7, R-02): real pwsh scripts/build-sut.ps1 rejects mismatched commit, missing pin file, and malformed pin digest before Git/Docker', () => {
  const buildSutPath = join(ROOT, 'scripts', 'build-sut.ps1');
  const buildSutText = readFileSync(buildSutPath, 'utf8');

  // Verify ConvertFrom-Json is wrapped in try/catch for malformed CLI output resilience (R-02)
  assert.match(buildSutText, /try\s*\{\s*\$resolvedDigest\s*=\s*\$resolvedJson\s*\|\s*ConvertFrom-Json\s*\}\s*catch/);

  const normalizePwsh = (raw: string): string =>
    raw
      .replace(/\x1B\[[0-9;]*m/g, '')
      .replace(/\r?\n\s*\|\s*/g, ' ')
      .replace(/\s+/g, ' ');

  // (1) Mismatched -UpstreamCommit fails fast with COMPOSE IMAGE TAG MISMATCH
  const mismatch = spawnSync(
    'pwsh',
    ['-NoProfile', '-File', buildSutPath, '-UpstreamCommit', '1234567890abcdef1234567890abcdef12345678'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  assert.notEqual(mismatch.status, 0, 'Expected build-sut.ps1 to exit non-zero on mismatched UpstreamCommit');
  assert.match(
    normalizePwsh(`${mismatch.stdout}\n${mismatch.stderr}`),
    /COMPOSE IMAGE TAG MISMATCH.*expected 'parabank:1234567'/
  );

  const tmp = mkdtempSync(join(tmpdir(), 'pb-build-sut-neg-'));
  try {
    // (2) Missing -ImagePinsPath fails fast before Docker
    const missingPins = spawnSync(
      'pwsh',
      ['-NoProfile', '-File', buildSutPath, '-ValidateImagePinsOnly', '-ImagePinsPath', join(tmp, 'does-not-exist.psd1')],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.notEqual(missingPins.status, 0, 'Expected build-sut.ps1 to exit non-zero on missing ImagePinsPath');
    assert.match(normalizePwsh(`${missingPins.stdout}\n${missingPins.stderr}`), /Container image pin file not found/);

    // (3) Malformed digest in -ImagePinsPath fails fast before Docker
    const badPinsPath = join(tmp, 'bad-pins.psd1');
    writeFileSync(
      badPinsPath,
      `@{
  MavenBuilder = @{ Tag = 'maven:3.9.16-eclipse-temurin-17-noble'; Digest = 'not-a-sha256' }
  ParaBankRuntime = @{ Tag = 'tomcat:10.1.57-jre21-temurin-noble'; Digest = 'sha256:0d187897e49c9ef3f642f52d19db7f4eab20657f4ab086e680481e10eb69d3fa' }
}\n`,
      'utf8'
    );
    const badPins = spawnSync(
      'pwsh',
      ['-NoProfile', '-File', buildSutPath, '-ValidateImagePinsOnly', '-ImagePinsPath', badPinsPath],
      { cwd: ROOT, encoding: 'utf8' }
    );
    assert.notEqual(badPins.status, 0, 'Expected build-sut.ps1 to exit non-zero on invalid sha256 digest');
    assert.match(normalizePwsh(`${badPins.stdout}\n${badPins.stderr}`), /absent or invalid sha256 Digest/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
