// Static check for test-style-06 (PB-STYLE-04), run in the CI `static` job with no SUT or Docker.
// It replaces typecheck for this non-TypeScript style (DR-PB-12 amendment).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const DIR = 'test-style-06';
const FOLDERS = ['Setup', 'Direct transfer', 'Rejections', 'Observed acceptance', 'Transaction history'];
const ROW_FIELDS = ['name', 'params', 'expectedStatus', 'bodyPattern'];
// DR-PB-13: the collection must never reset, wipe or reconfigure the SUT; the runner resets it, guarded.
const DESTRUCTIVE = /\b(initializeDB|cleanDB|setParameter)\b/;
const PINNED_IMAGE = /DEFAULT_NEWMAN_IMAGE\s*=\s*'postman\/newman:[\w.-]+@sha256:[a-f0-9]{64}'/;
const LOOPBACK = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

const problems = [];
const check = (condition, message) => {
  if (!condition) problems.push(message);
};

const parsed = {};
for (const name of readdirSync(DIR).filter((file) => file.endsWith('.json'))) {
  const text = readFileSync(join(DIR, name), 'utf8');
  check(!DESTRUCTIVE.test(text), `${name} names a destructive operation (initializeDB, cleanDB or setParameter)`);
  try {
    parsed[name] = JSON.parse(text);
  } catch (error) {
    problems.push(`${name} is not valid JSON: ${error.message}`);
  }
}

const collection = parsed['parabank-fund-transfer.postman_collection.json'];
check(collection, 'the collection file is missing or invalid');
if (collection) {
  check(collection.info?.schema?.includes('/v2.1.0/'), 'the collection is not in Postman v2.1 format');
  const names = (collection.item ?? []).map((item) => item.name);
  for (const folder of FOLDERS) check(names.includes(folder), `the collection has no "${folder}" folder`);
}

const rows = parsed['rejections.data.json'];
check(Array.isArray(rows) && rows.length === 6, 'rejections.data.json must hold exactly 6 rows');
for (const [index, row] of (Array.isArray(rows) ? rows : []).entries()) {
  for (const field of ROW_FIELDS) check(row && field in row, `rejections.data.json row ${index + 1} lacks "${field}"`);
}

const environment = parsed['local.postman_environment.json'];
const baseUrl = environment?.values?.find((value) => value.key === 'baseUrl')?.value;
let host;
try {
  host = new URL(baseUrl).hostname.toLowerCase();
} catch {
  host = undefined;
}
check(host && LOOPBACK.has(host), `the environment baseUrl must be loopback (found ${baseUrl})`);

check(PINNED_IMAGE.test(readFileSync(join(DIR, 'run.mjs'), 'utf8')), 'run.mjs must pin DEFAULT_NEWMAN_IMAGE by @sha256 digest');

if (problems.length > 0) {
  console.error(`check:style-06 FAILED:\n  - ${problems.join('\n  - ')}`);
  process.exitCode = 1;
} else {
  console.log(`check:style-06 OK: ${FOLDERS.length} folders, ${rows.length} rejection rows, loopback baseUrl, digest-pinned image, no destructive operation in the JSON.`);
}
