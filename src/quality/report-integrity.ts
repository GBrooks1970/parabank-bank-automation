import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

export interface ScenarioResult {
  name: string;
  result: string;
}

export interface ReportCoverageResult {
  scenarioNames: string[];
  results: Map<string, string>;
  missingScenarioNames: string[];
  nonSuccessScenarios: ScenarioResult[];
  unexpectedScenarioNames: string[];
  invalidArtifactIndexes: number[];
}

export interface ActivityVerificationResult {
  expectedActivities: string[];
  foundActivities: string[];
  missingActivities: string[];
}

/** Extract concrete Scenario and Scenario Outline names from Gherkin source. */
export function scenarioNamesFromFeature(source: string): string[] {
  return source
    .split(/\r?\n/)
    .flatMap((line) => {
      const match = /^\s*Scenario(?: Outline)?:\s*(.+)$/.exec(line);
      return match ? [match[1].trim()] : [];
    });
}

/**
 * Verify Serenity JSON report artefacts against an expected list of scenarios.
 * Strictly verifies that every expected scenario is present by its exact name
 * and has result === 'SUCCESS', and detects missing, non-SUCCESS, or unexpected scenarios.
 */
export function verifySerenityReport(
  expectedScenarios: readonly string[],
  artifactJsonTexts: readonly string[]
): ReportCoverageResult {
  const results = new Map<string, string>();
  const invalidArtifactIndexes: number[] = [];

  artifactJsonTexts.forEach((text, index) => {
    try {
      const parsed = JSON.parse(text) as { name?: unknown; result?: unknown } | null;
      if (parsed && typeof parsed === 'object' && typeof parsed.name === 'string') {
        results.set(parsed.name, String(parsed.result));
      }
    } catch {
      invalidArtifactIndexes.push(index);
    }
  });

  const missingScenarioNames: string[] = [];
  const nonSuccessScenarios: ScenarioResult[] = [];
  for (const name of expectedScenarios) {
    const result = results.get(name);
    if (result === undefined) {
      missingScenarioNames.push(name);
    } else if (result !== 'SUCCESS') {
      nonSuccessScenarios.push({ name, result });
    }
  }

  const unexpectedScenarioNames: string[] = [];
  for (const name of results.keys()) {
    if (!expectedScenarios.includes(name)) {
      unexpectedScenarioNames.push(name);
    }
  }

  return {
    scenarioNames: [...expectedScenarios],
    results,
    missingScenarioNames,
    nonSuccessScenarios,
    unexpectedScenarioNames,
    invalidArtifactIndexes
  };
}

/** Compare feature names with Serenity JSON artefacts, verifying presence and SUCCESS outcome. */
export function inspectSerenityCoverage(
  featureSources: readonly string[],
  artifactJsonTexts: readonly string[]
): ReportCoverageResult {
  const scenarioNames = featureSources.flatMap(scenarioNamesFromFeature);
  return verifySerenityReport(scenarioNames, artifactJsonTexts);
}

/** Format standard failure diagnostic strings from a ReportCoverageResult. */
export function formatReportCoverageFailures(
  coverage: ReportCoverageResult,
  artifactFileNames?: readonly string[]
): string[] {
  const failures: string[] = [];
  for (const index of coverage.invalidArtifactIndexes) {
    const fileLabel = artifactFileNames && artifactFileNames[index] ? artifactFileNames[index] : `index ${index}`;
    failures.push(`invalid Serenity JSON artefact: ${fileLabel}`);
  }
  for (const name of coverage.missingScenarioNames) {
    failures.push(`scenario missing from Serenity artefacts: '${name}'`);
  }
  for (const { name, result } of coverage.nonSuccessScenarios) {
    failures.push(`scenario '${name}' is ${result}, not SUCCESS`);
  }
  for (const name of coverage.unexpectedScenarioNames) {
    failures.push(`unexpected scenario in Serenity artefacts: '${name}'`);
  }
  return failures;
}

/** Recursively collect all activity descriptions from child nodes of a Serenity testStep. */
export function collectChildActivityDescriptions(step: { children?: unknown }): string[] {
  const descriptions: string[] = [];
  if (Array.isArray(step.children)) {
    for (const child of step.children) {
      if (child && typeof child === 'object') {
        if (typeof (child as { description?: unknown }).description === 'string') {
          descriptions.push((child as { description: string }).description);
        }
        descriptions.push(...collectChildActivityDescriptions(child as { children?: unknown }));
      }
    }
  }
  return descriptions;
}

/** Recursively collect all activity descriptions from Serenity testStep nodes. */
export function collectStepDescriptions(step: { description?: unknown; children?: unknown }): string[] {
  const descriptions: string[] = [];
  if (typeof step.description === 'string') {
    descriptions.push(step.description);
  }
  descriptions.push(...collectChildActivityDescriptions(step));
  return descriptions;
}

/**
 * Expected UI-lane REST cross-check activity patterns (TRIAGE-13 / R-08).
 * Ensures REST cross-checks appear as named Serenity child activities in the report.
 */
export const EXPECTED_REST_CROSS_CHECK_PATTERNS: readonly string[] = [
  'the REST balance of account',
  'the REST transaction descriptions of account',
  'the REST customer id of account',
  'sets loan parameters via REST'
];

/**
 * Verify that required REST cross-check activities are present across Serenity report JSON artifacts.
 */
export function verifyRestCrossCheckActivities(
  artifactJsonTexts: readonly string[],
  requiredPatterns: readonly string[] = EXPECTED_REST_CROSS_CHECK_PATTERNS
): ActivityVerificationResult {
  const allChildDescriptions: string[] = [];

  for (const text of artifactJsonTexts) {
    try {
      const parsed = JSON.parse(text) as { testSteps?: unknown[] } | null;
      if (parsed && Array.isArray(parsed.testSteps)) {
        for (const step of parsed.testSteps) {
          if (step && typeof step === 'object') {
            allChildDescriptions.push(...collectChildActivityDescriptions(step as { children?: unknown }));
          }
        }
      }
    } catch {
      // Ignore invalid JSON; handled by verifySerenityReport
    }
  }

  const foundActivities: string[] = [];
  const missingActivities: string[] = [];

  for (const pattern of requiredPatterns) {
    const matched = allChildDescriptions.some((desc) => desc.toLowerCase().includes(pattern.toLowerCase()));
    if (matched) {
      foundActivities.push(pattern);
    } else {
      missingActivities.push(pattern);
    }
  }

  return {
    expectedActivities: [...requiredPatterns],
    foundActivities,
    missingActivities
  };
}

const LOGIN_CREDENTIAL_URL_RE = /\/parabank\/services\/bank\/login\/[^/\s"'<>\\]+\/[^/\s"'<>\\]+/i;
const CREDENTIAL_SCAN_EXTENSIONS = new Set(['.json', '.html', '.htm']);
const BASE64_CONTENT_RE = /"(?:contents|value|data)"\s*:\s*"([A-Za-z0-9+/]{24,}={0,2})"/g;

function walkArtifactFiles(root: string): string[] {
  if (!existsSync(root)) return [];
  const files: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = join(root, entry.name);
    if (lstatSync(full).isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      files.push(...walkArtifactFiles(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

/**
 * Scans a Serenity report directory for leaked `/parabank/services/bank/login/<user>/<pass>`
 * URLs in raw JSON/HTML artefacts and base64-encoded Serenity HTTPRequestResponse payloads (R-03).
 */
export function findLoginCredentialLeaks(siteRoot: string): string[] {
  const leaks: string[] = [];
  for (const file of walkArtifactFiles(siteRoot)) {
    const ext = extname(file).toLowerCase();
    if (!CREDENTIAL_SCAN_EXTENSIONS.has(ext)) continue;
    const rel = relative(siteRoot, file).split(sep).join('/');
    const raw = readFileSync(file, 'utf8');

    if (LOGIN_CREDENTIAL_URL_RE.test(raw)) {
      leaks.push(`${rel}: plaintext /parabank/services/bank/login/<user>/<pass> URL detected`);
      continue;
    }

    if (ext === '.json') {
      for (const match of raw.matchAll(BASE64_CONTENT_RE)) {
        try {
          const decoded = Buffer.from(match[1], 'base64').toString('utf8');
          if (LOGIN_CREDENTIAL_URL_RE.test(decoded)) {
            leaks.push(`${rel}: base64-encoded /parabank/services/bank/login/<user>/<pass> URL detected`);
            break;
          }
        } catch {
          // Ignore non-base64 strings
        }
      }
    }
  }
  return leaks;
}

/**
 * Throws if any Serenity report artefact contains a plaintext or base64-encoded login credential URL.
 */
export function assertNoLoginCredentialLeak(siteRoot: string): void {
  const leaks = findLoginCredentialLeaks(siteRoot);
  if (leaks.length > 0) {
    throw new Error(`Serenity report credential-leak check failed:\n- ${leaks.join('\n- ')}`);
  }
}
