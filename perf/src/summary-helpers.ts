/**
 * Pure k6-free HTML escaping and GitHub run-URL guards shared between the k6
 * performance-smoke script (bundled by esbuild) and Node unit tests (R-04).
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Accepts only strict HTTPS GitHub URLs free of whitespace or HTML-attribute breakout
 * characters. Returns an empty string for non-HTTPS, non-GitHub, or unsafe values.
 */
export function safeGitHubRunUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!/^https:\/\/github\.com\/[^\s"'<>]+$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}
