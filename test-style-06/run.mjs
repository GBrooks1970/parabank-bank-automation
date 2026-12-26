// Test style 06 (PB-STYLE-04): runs the fund-transfer Postman collection with Newman in a
// digest-pinned Docker image against the local pinned ParaBank SUT, then gates on the count.
//
// Order: loopback guard -> host-side reset (initializeDB, 204) -> two Newman passes -> count gate.
// Node built-ins only; Newman is never an npm dependency here (PB-STYLE-04 v2, D1 and D8).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

// Postman's official image, frozen upstream since 2024-06-10 (Newman 6.1.3 on Node 16).
// See docs/container-image-pin-policy.md. Override with NEWMAN_IMAGE only to test a refresh.
export const DEFAULT_NEWMAN_IMAGE =
  'postman/newman:6.1.3-alpine@sha256:d9b5e780ead0026bbb37f3759cd7b10fc8a88cd4030c8266a7c5e343d75a5198';

export const EXPECTED_TEST_REQUESTS = 11;
const COLLECTION = 'parabank-fund-transfer.postman_collection.json';
const ENVIRONMENT = 'local.postman_environment.json';
const DATA = 'rejections.data.json';
const LOOPBACK_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/** DR-PB-13: this lane resets data, so it refuses any host but the local SUT. */
export function assertLoopback(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    parsed = undefined;
  }
  const ok = parsed && (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
    LOOPBACK_HOSTNAMES.has(parsed.hostname.toLowerCase());
  if (!ok) {
    throw new Error(
      `Test style 06 refuses PARABANK_URL=${url}: it resets data (initializeDB) before every run, so it runs ` +
        'only against the local pinned SUT (localhost / 127.0.0.1 / ::1). Docker was not started (DR-PB-13).'
    );
  }
  return parsed;
}

/** The SUT address as seen from inside the Newman container. */
export function containerTarget(hostUrl, platform = process.platform) {
  if (platform === 'linux') return { url: hostUrl.origin, networkArgs: ['--network', 'host'] };
  const inside = new URL(hostUrl.origin);
  inside.hostname = 'host.docker.internal';
  return { url: inside.origin, networkArgs: [] };
}

/** Counts executed test requests (outside Setup, carrying assertions) and failures in a Newman JSON report. */
export function summariseReport(report) {
  const folderOf = new Map();
  for (const top of report.collection?.item ?? []) {
    const visit = (node) => {
      folderOf.set(node.id, top.name);
      for (const child of node.item ?? []) visit(child);
    };
    visit(top);
  }
  // Newman writes one execution per HTTP call, so an item that also calls pm.sendRequest appears
  // several times. Count each item once per iteration.
  const counted = new Set();
  for (const execution of report.run?.executions ?? []) {
    if (folderOf.get(execution.item?.id) === 'Setup' || (execution.assertions?.length ?? 0) === 0) continue;
    counted.add(`${execution.item.id}#${execution.cursor?.iteration ?? 0}`);
  }
  return { testRequests: counted.size, failures: report.run?.failures?.length ?? 0 };
}

async function resetSut(base) {
  const url = `${base}/parabank/services/bank/initializeDB`;
  let response;
  try {
    response = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(15_000) });
  } catch (error) {
    throw new Error(
      `test-style-06: the SUT is not reachable at ${base} (${error instanceof Error ? error.message : error}). ` +
        'Start it with: pwsh ./scripts/build-sut.ps1; docker compose up -d; pwsh ./scripts/gate.ps1'
    );
  }
  if (response.status !== 204) throw new Error(`test-style-06: reset returned ${response.status}, expected 204`);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isMain) {
  const HERE = dirname(fileURLToPath(import.meta.url));
  const OUT = resolve(HERE, 'newman');
  const image = process.env.NEWMAN_IMAGE || DEFAULT_NEWMAN_IMAGE;
  const requested = process.env.PARABANK_URL || 'http://localhost:8090';

  try {
    const hostUrl = assertLoopback(requested);
    await resetSut(hostUrl.origin);
    console.log(`test-style-06: SUT reset at ${hostUrl.origin} (204)`);

    const target = containerTarget(hostUrl);
    const userArgs = typeof process.getuid === 'function' ? ['--user', `${process.getuid()}:${process.getgid()}`] : [];
    rmSync(OUT, { recursive: true, force: true });
    mkdirSync(OUT, { recursive: true });

    const passes = [
      { name: 'pass1', folders: ['Setup', 'Direct transfer', 'Observed acceptance', 'Transaction history'], data: [] },
      { name: 'pass2', folders: ['Setup', 'Rejections'], data: ['-d', DATA] }
    ];

    let total = 0;
    let failures = 0;
    const problems = [];
    for (const pass of passes) {
      const args = [
        'run', '--rm', ...target.networkArgs, ...userArgs,
        '-v', `${HERE}:/etc/newman:ro`,
        '-v', `${OUT}:/out`,
        image,
        'run', COLLECTION, '-e', ENVIRONMENT, '--env-var', `baseUrl=${target.url}`,
        ...pass.folders.flatMap((folder) => ['--folder', folder]),
        ...pass.data,
        '--reporters', 'cli,junit,json',
        '--reporter-junit-export', `/out/${pass.name}-junit.xml`,
        '--reporter-json-export', `/out/${pass.name}.json`
      ];
      console.log(`test-style-06: docker ${args.join(' ')}`);
      const result = spawnSync('docker', args, { stdio: 'inherit' });
      if (result.error) throw result.error;
      if (result.status !== 0) problems.push(`${pass.name}: Newman exited ${result.status}`);

      const reportPath = resolve(OUT, `${pass.name}.json`);
      if (!existsSync(reportPath)) {
        problems.push(`${pass.name}: no JSON report written`);
        continue;
      }
      const summary = summariseReport(JSON.parse(readFileSync(reportPath, 'utf8')));
      console.log(`test-style-06: ${pass.name} ran ${summary.testRequests} test requests, ${summary.failures} failures`);
      total += summary.testRequests;
      failures += summary.failures;
    }

    if (total !== EXPECTED_TEST_REQUESTS) problems.push(`expected ${EXPECTED_TEST_REQUESTS} test requests, ran ${total}`);
    if (failures !== 0) problems.push(`${failures} failure(s) reported by Newman`);
    if (problems.length > 0) {
      console.error(`test-style-06: FAILED - ${problems.join('; ')}`);
      process.exitCode = 1;
    } else {
      console.log(`test-style-06: PASS - ${total} of ${EXPECTED_TEST_REQUESTS} test requests, 0 failures`);
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
