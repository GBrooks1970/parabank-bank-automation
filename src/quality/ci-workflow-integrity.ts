import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ActionPin {
  action: string;
  ref: string;
  comment?: string;
  isPinnedSha: boolean;
  hasVersionComment: boolean;
  lineNumber: number;
  rawLine: string;
}

export interface ActionPinAuditResult {
  valid: boolean;
  pins: ActionPin[];
  errors: string[];
}

export interface CiWorkflowAuditResult {
  valid: boolean;
  errors: string[];
}

const SHA_40_REGEX = /^[0-9a-f]{40}$/i;

/**
 * Extracts and audits all action pins (`uses: owner/repo@ref # comment`) from workflow YAML content.
 */
export function extractActionPins(yamlContent: string): ActionPin[] {
  const pins: ActionPin[] = [];
  const lines = yamlContent.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = /^\s*(?:-\s+)?uses:\s*([^@\s]+)@([^\s#]+)(?:\s*#\s*([^\s\r\n]+))?/.exec(line);
    if (!match) continue;

    const action = match[1].trim();
    const ref = match[2].trim();
    const comment = match[3]?.trim();

    // Skip local actions (./) or docker images (docker://)
    if (action.startsWith('./') || action.startsWith('docker://')) {
      continue;
    }

    const isPinnedSha = SHA_40_REGEX.test(ref);
    const hasVersionComment = !!comment && /^v?\d+/i.test(comment);

    pins.push({
      action,
      ref,
      comment,
      isPinnedSha,
      hasVersionComment,
      lineNumber: i + 1,
      rawLine: line.trim()
    });
  }

  return pins;
}

/**
 * Audits all external actions in a workflow string for strict 40-character SHA pinning and version comments.
 */
export function auditActionPins(yamlContent: string, fileName = 'workflow.yml'): ActionPinAuditResult {
  const pins = extractActionPins(yamlContent);
  const errors: string[] = [];

  for (const pin of pins) {
    if (!pin.isPinnedSha) {
      errors.push(`${fileName}:${pin.lineNumber} Action '${pin.action}' is not pinned to a 40-character commit SHA (got '${pin.ref}')`);
    }
    if (!pin.hasVersionComment) {
      errors.push(`${fileName}:${pin.lineNumber} Action '${pin.action}' lacks a human-readable release comment (e.g. '# v1.2.3')`);
    }
  }

  return {
    valid: errors.length === 0,
    pins,
    errors
  };
}

/**
 * Audits all workflow files in `.github/workflows/` for action pin compliance.
 */
export function auditAllWorkflowPins(workflowsDir: string): ActionPinAuditResult {
  const errors: string[] = [];
  const allPins: ActionPin[] = [];

  const files = readdirSync(workflowsDir)
    .filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'))
    .sort();

  for (const file of files) {
    const fullPath = join(workflowsDir, file);
    const content = readFileSync(fullPath, 'utf8');
    const result = auditActionPins(content, file);
    allPins.push(...result.pins);
    errors.push(...result.errors);
  }

  return {
    valid: errors.length === 0,
    pins: allPins,
    errors
  };
}

/**
 * Splits the `jobs:` section of a workflow YAML into a map of `jobName -> jobBody`,
 * completely independent of job declaration order (R-09).
 */
export function extractJobBlocks(yamlContent: string): Map<string, string> {
  const jobs = new Map<string, string>();
  const lines = yamlContent.split(/\r?\n/);

  let inJobs = false;
  let currentJob: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (currentJob !== null) {
      jobs.set(currentJob, buffer.join('\n'));
    }
  };

  for (const line of lines) {
    if (!inJobs) {
      if (/^jobs:\s*$/.test(line)) {
        inJobs = true;
      }
      continue;
    }

    // Stop if another top-level YAML key starts after jobs:
    if (/^[A-Za-z0-9_-]+:\s*/.test(line)) {
      flush();
      currentJob = null;
      break;
    }

    const jobHeader = /^ {2}([a-z0-9_-]+):\s*(?:#.*)?$/i.exec(line);
    if (jobHeader) {
      flush();
      currentJob = jobHeader[1];
      buffer = [];
    } else if (currentJob !== null) {
      buffer.push(line);
    }
  }
  flush();

  return jobs;
}

/**
 * Extracts the top-level `concurrency:` block (column 0) before `jobs:`.
 */
function extractTopLevelConcurrencyBlock(yamlContent: string): string | null {
  const lines = yamlContent.split(/\r?\n/);
  const block: string[] = [];
  let inBlock = false;

  for (const line of lines) {
    if (!inBlock) {
      if (/^concurrency:\s*(?:#.*)?$/.test(line)) {
        inBlock = true;
        block.push(line);
      }
      continue;
    }
    if (/^\S/.test(line) && !line.startsWith('#')) {
      break;
    }
    block.push(line);
  }

  return block.length > 0 ? block.join('\n') : null;
}

/**
 * Verifies that every `actions/checkout` step inside a read-only job sets `persist-credentials: false`.
 */
function hasCheckoutWithoutPersistCredentialsFalse(jobBody: string): boolean {
  const lines = jobBody.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/uses:\s*actions\/checkout@/.test(lines[i])) {
      let foundPersistFalse = false;
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j];
        if (/^\s*-\s+(?:name|uses|run|id|if):/.test(next)) break;
        if (/^\s*persist-credentials:\s*false\b/.test(next)) {
          foundPersistFalse = true;
          break;
        }
      }
      if (!foundPersistFalse) return true;
    }
  }
  return false;
}

/**
 * Validates the structure and gates of `.github/workflows/ci.yml` (R-01, R-09).
 */
export function verifyCiWorkflow(ciContent: string): CiWorkflowAuditResult {
  const errors: string[] = [];

  // 1. Top-level concurrency configuration: branch-conditional cancellation so PR runs cancel
  // immediately while main verification and deploy-pages never abort mid-deployment (R-01).
  const topConcurrency = extractTopLevelConcurrencyBlock(ciContent);
  if (!topConcurrency || !/group:\s*\$\{\{\s*github\.workflow\s*\}\}-\$\{\{\s*github\.ref\s*\}\}/.test(topConcurrency)) {
    errors.push("ci.yml missing top-level concurrency group '${{ github.workflow }}-${{ github.ref }}'");
  }
  if (!topConcurrency || !/cancel-in-progress:\s*\$\{\{\s*github\.ref\s*!=\s*'refs\/heads\/main'\s*\}\}/.test(topConcurrency)) {
    errors.push("ci.yml top-level concurrency must set \"cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}\"");
  }

  const jobs = extractJobBlocks(ciContent);

  // Every job must declare an explicit timeout-minutes bound.
  for (const [jobName, jobBody] of jobs.entries()) {
    if (!/^\s+timeout-minutes:\s*\d+/m.test(jobBody)) {
      errors.push(`ci.yml job '${jobName}' missing 'timeout-minutes'`);
    }
  }

  // 2. static job existence and composition
  const staticJobText = jobs.get('static');
  if (staticJobText === undefined) {
    errors.push("ci.yml missing 'static' job");
  } else {
    if (hasCheckoutWithoutPersistCredentialsFalse(staticJobText)) {
      errors.push("static job checkout missing 'persist-credentials: false'");
    }
    if (!staticJobText.includes('npm ci')) {
      errors.push("static job missing 'npm ci'");
    }
    if (!staticJobText.includes('npm run lint:tags')) {
      errors.push("static job missing 'npm run lint:tags'");
    }
    if (!staticJobText.includes('npm run lint:kanban')) {
      errors.push("static job missing 'npm run lint:kanban'");
    }
    if (!staticJobText.includes('npm run typecheck')) {
      errors.push("static job missing 'npm run typecheck'");
    }
    if (!staticJobText.includes('npm run typecheck:style-02')) {
      errors.push("static job missing 'npm run typecheck:style-02'");
    }
    if (!staticJobText.includes('npm run typecheck:style-03')) {
      errors.push("static job missing 'npm run typecheck:style-03'");
    }
    if (!staticJobText.includes('npm run perf:typecheck')) {
      errors.push("static job missing 'npm run perf:typecheck'");
    }
    if (!staticJobText.includes('npm run test:unit')) {
      errors.push("static job missing 'npm run test:unit'");
    }
    if (!staticJobText.includes('npm run check:style-06')) {
      errors.push("static job missing 'npm run check:style-06'");
    }

    // Dependency audit non-blocking check
    const hasAuditCommand = /npm audit --audit-level=high --omit=optional/.test(staticJobText);
    const hasContinueOnError = /continue-on-error:\s*true\s*\r?\n\s+run:\s*npm audit --audit-level=high/.test(staticJobText);

    if (!hasAuditCommand) {
      errors.push("static job missing 'npm audit --audit-level=high --omit=optional'");
    }
    if (!hasContinueOnError) {
      errors.push("static job audit step missing 'continue-on-error: true'");
    }
  }

  // 3. sut-boot-gate needs static and read-only checkout
  const sutJobText = jobs.get('sut-boot-gate');
  if (sutJobText === undefined) {
    errors.push("ci.yml missing 'sut-boot-gate' job");
  } else {
    if (!/needs:\s*static\b/.test(sutJobText)) {
      errors.push("sut-boot-gate job missing 'needs: static' dependency gate");
    }
    if (hasCheckoutWithoutPersistCredentialsFalse(sutJobText)) {
      errors.push("sut-boot-gate job checkout missing 'persist-credentials: false'");
    }
  }

  // 4. deploy-pages needs sut-boot-gate and keeps cancel-in-progress: false
  const pagesJobText = jobs.get('deploy-pages');
  if (pagesJobText === undefined) {
    errors.push("ci.yml missing 'deploy-pages' job");
  } else {
    if (!/needs:\s*sut-boot-gate\b/.test(pagesJobText)) {
      errors.push("deploy-pages job missing 'needs: sut-boot-gate' dependency gate");
    }
    if (!/concurrency:[\s\S]*?cancel-in-progress:\s*false\b/.test(pagesJobText)) {
      errors.push("deploy-pages job missing 'cancel-in-progress: false'");
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Validates `.github/workflows/dependency-audit.yml` (XPS-01 D6).
 */
export function verifyDependencyAuditWorkflow(content: string): CiWorkflowAuditResult {
  const errors: string[] = [];

  if (!/schedule:[\s\S]*?cron:\s*['"]0 6 \* \* 1['"]/.test(content)) {
    errors.push("dependency-audit.yml missing weekly Monday 06:00 UTC schedule");
  }
  if (!/^\s+workflow_dispatch:/m.test(content)) {
    errors.push("dependency-audit.yml missing workflow_dispatch trigger");
  }
  if (!/^\s+pull_request:/m.test(content)) {
    errors.push("dependency-audit.yml missing pull_request trigger");
  }

  const topConcurrency = extractTopLevelConcurrencyBlock(content);
  if (!topConcurrency || !/cancel-in-progress:\s*false\b/.test(topConcurrency)) {
    errors.push("dependency-audit.yml missing top-level 'cancel-in-progress: false'");
  }
  if (!/^permissions:\s*\r?\n\s+contents:\s*read\b/m.test(content)) {
    errors.push("dependency-audit.yml missing least-privilege 'permissions: contents: read'");
  }

  const jobs = extractJobBlocks(content);
  const auditJob = jobs.get('audit');
  if (auditJob === undefined) {
    errors.push("dependency-audit.yml missing 'audit' job");
  } else {
    if (!/^\s+timeout-minutes:\s*\d+/m.test(auditJob)) {
      errors.push("dependency-audit.yml audit job missing 'timeout-minutes'");
    }
    if (hasCheckoutWithoutPersistCredentialsFalse(auditJob)) {
      errors.push("dependency-audit.yml checkout missing 'persist-credentials: false'");
    }
    if (!auditJob.includes('npm run audit:ci')) {
      errors.push("dependency-audit.yml audit job missing 'npm run audit:ci'");
    }
    if (!/retention-days:\s*7\b/.test(auditJob) || !/if-no-files-found:\s*error\b/.test(auditJob)) {
      errors.push("dependency-audit.yml missing 7-day artefact upload with 'if-no-files-found: error'");
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Asserts that the CI workflow adheres to all architecture constraints.
 */
export function assertCiWorkflowIntegrity(ciContent: string): void {
  const result = verifyCiWorkflow(ciContent);
  if (!result.valid) {
    throw new Error(`CI workflow integrity violation:\n${result.errors.map((e) => `  - ${e}`).join('\n')}`);
  }
}
