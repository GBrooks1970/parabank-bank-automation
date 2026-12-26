#!/usr/bin/env node
/**
 * Promotes provenanced k6 performance report snapshots from a downloaded
 * artifact or isolated run-output directory into the committed report location (perf/report).
 *
 * Designed with zero external dependencies (Node standard library only) so that
 * the GitHub Actions `publish` job can run it in a clean environment without `npm ci`
 * or any third-party code executing under a write token.
 */

import { existsSync, mkdirSync, readFileSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HEX_SHA_RE = /^[0-9a-f]{7,40}$/i;
const ISO_INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Validates provenance and run outcome, then promotes performance summary files.
 * Fails closed before modifying targetDir if provenance is invalid, expectedRef
 * mismatches, failure-metadata.json is present, or run-metadata.json is not 'success'.
 *
 * @param {string} sourceDir Directory containing downloaded artifact files
 * @param {string} targetDir Directory to promote report files into (perf/report)
 * @param {{ expectedRef?: string }} [options]
 * @returns {{ summaryJsonPath: string; indexPath: string; generatedAt: string; sourceRef: string }}
 */
export function promoteSnapshotFromArtifact(sourceDir, targetDir, options = {}) {
  const resolvedSource = resolve(process.cwd(), sourceDir);
  const resolvedTarget = resolve(process.cwd(), targetDir);

  // R-04: refuse promotion if the producer recorded failure diagnostics.
  const failureMetaPath = join(resolvedSource, 'failure-metadata.json');
  if (existsSync(failureMetaPath)) {
    throw new Error(`Cannot promote snapshot: failure-metadata.json is present in ${resolvedSource}`);
  }

  // R-04: if run-metadata.json exists, it must parse cleanly and record status === 'success'.
  const runMetaPath = join(resolvedSource, 'run-metadata.json');
  if (existsSync(runMetaPath)) {
    let runMeta;
    try {
      runMeta = JSON.parse(readFileSync(runMetaPath, 'utf8'));
    } catch (err) {
      throw new Error(`Cannot promote snapshot: malformed JSON in ${runMetaPath}: ${err.message}`);
    }
    if (!runMeta || typeof runMeta !== 'object' || runMeta.status !== 'success') {
      throw new Error(
        `Cannot promote snapshot: run-metadata.json status is '${runMeta?.status ?? '(missing)'}' (expected 'success')`
      );
    }
  }

  const summaryJsonPath = join(resolvedSource, 'perf-summary.json');
  if (!existsSync(summaryJsonPath)) {
    throw new Error(`Cannot promote snapshot: perf-summary.json not found in ${resolvedSource}`);
  }

  let parsed;
  try {
    const raw = readFileSync(summaryJsonPath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Cannot promote snapshot: malformed JSON in ${summaryJsonPath}: ${err.message}`);
  }

  const generatedAt = parsed?.provenance?.generatedAt;
  const sourceRef = parsed?.provenance?.sourceRef;

  if (
    typeof generatedAt !== 'string' ||
    !ISO_INSTANT_RE.test(generatedAt.trim()) ||
    Number.isNaN(Date.parse(generatedAt.trim()))
  ) {
    throw new Error(`Cannot promote snapshot: missing or invalid provenance.generatedAt in ${summaryJsonPath}`);
  }

  if (typeof sourceRef !== 'string' || !HEX_SHA_RE.test(sourceRef.trim())) {
    throw new Error(
      `Cannot promote snapshot: missing or invalid provenance.sourceRef in ${summaryJsonPath} (must be 7-40 hex SHA)`
    );
  }

  if (options.expectedRef !== undefined) {
    const expected = typeof options.expectedRef === 'string' ? options.expectedRef.trim() : '';
    if (!HEX_SHA_RE.test(expected)) {
      throw new Error(`Cannot promote snapshot: invalid --expected-ref '${options.expectedRef}' (must be 7-40 hex SHA)`);
    }
    if (sourceRef.trim().toLowerCase() !== expected.toLowerCase()) {
      throw new Error(
        `Cannot promote snapshot: provenance.sourceRef '${sourceRef.trim()}' does not match expected ref '${expected}'`
      );
    }
  }

  // Ensure index.html exists in source (check index.html or fallback to perf-summary.html)
  let sourceIndexPath = join(resolvedSource, 'index.html');
  const fallbackHtmlPath = join(resolvedSource, 'perf-summary.html');

  if (!existsSync(sourceIndexPath)) {
    if (existsSync(fallbackHtmlPath)) {
      sourceIndexPath = fallbackHtmlPath;
    } else {
      throw new Error(`Cannot promote snapshot: neither index.html nor perf-summary.html found in ${resolvedSource}`);
    }
  }

  // Ensure target directory exists
  mkdirSync(resolvedTarget, { recursive: true });

  const targetJsonPath = join(resolvedTarget, 'perf-summary.json');
  const targetIndexPath = join(resolvedTarget, 'index.html');

  copyFileSync(summaryJsonPath, targetJsonPath);
  copyFileSync(sourceIndexPath, targetIndexPath);

  return {
    summaryJsonPath: targetJsonPath,
    indexPath: targetIndexPath,
    generatedAt: generatedAt.trim(),
    sourceRef: sourceRef.trim(),
  };
}

function parseCliArgs(argv) {
  const positional = [];
  let expectedRef;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--expected-ref') {
      const value = argv[++i];
      if (!value || value.startsWith('--')) {
        throw new Error('missing value for --expected-ref');
      }
      expectedRef = value;
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  return {
    sourceDir: positional[0] || 'perf/run-output',
    targetDir: positional[1] || 'perf/report',
    expectedRef,
  };
}

// CLI entry point
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  try {
    const { sourceDir, targetDir, expectedRef } = parseCliArgs(process.argv.slice(2));
    const result = promoteSnapshotFromArtifact(sourceDir, targetDir, expectedRef ? { expectedRef } : {});
    console.log(
      `perf: promoted snapshot from ${sourceDir} to ${targetDir} (generatedAt: ${result.generatedAt}, sourceRef: ${result.sourceRef.slice(0, 7)})`
    );
  } catch (err) {
    console.error(`perf: snapshot promotion failed: ${err.message}`);
    process.exit(1);
  }
}
