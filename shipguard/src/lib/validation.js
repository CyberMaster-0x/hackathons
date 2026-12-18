// Pure validation helpers. No network, fully unit tested.

export function normaliseProjectKeyStrict(value) {
  const key = String(value || '').trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]{1,19}$/.test(key) ? key : null;
}

export function normaliseIssueKey(value) {
  const key = String(value || '').trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]{1,19}-\d+$/.test(key) ? key : null;
}

const NO_VERSION = new Set([
  '', 'null', 'undefined', 'none', 'no', 'n/a', 'na', 'all', 'all open work',
  'all open work and recent done work', 'no version', 'no fix version',
  'no fixversion', 'not specified', 'any',
]);

export function normaliseFixVersion(value) {
  // Rovo/LLM inputs arrive as "null", "none", { name: "v1.0" }, quoted
  // strings, etc. Treating "null" as a real version name scopes the JQL to
  // a version that does not exist, finds zero issues, and falsely reports
  // a clean 100/100 release. Map every no-version spelling to null.
  if (value && typeof value === 'object') value = value.name || value.value || '';
  const version = String(value || '').trim().replace(/^["'`]+|["'`]+$/g, '').trim();
  if (NO_VERSION.has(version.toLowerCase())) return null;
  if (version.length > 120) throw new Error('Fix version name is too long.');
  return version;
}

export function escapeJqlString(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function buildReleaseJql(projectKey, fixVersion) {
  const project = normaliseProjectKeyStrict(projectKey);
  if (!project) throw new Error('A valid Jira project key is required, for example KAN.');
  const version = normaliseFixVersion(fixVersion);
  if (version) {
    return `project = "${escapeJqlString(project)}" AND fixVersion = "${escapeJqlString(version)}" ORDER BY priority DESC`;
  }
  return `project = "${escapeJqlString(project)}" AND (statusCategory != Done OR updated >= -14d) ORDER BY priority DESC`;
}

export function validateMitigationItems(items, limit = 10) {
  if (!Array.isArray(items)) throw new Error('Mitigation items must be a list.');
  const seen = new Set();
  const valid = [];
  const rejected = [];
  for (const item of items.slice(0, limit)) {
    const issueKey = normaliseIssueKey(item?.issueKey);
    const title = String(item?.title || '').trim().replace(/\s+/g, ' ');
    if (!issueKey || title.length < 8 || title.length > 240) {
      rejected.push({ parent: item?.issueKey || 'unknown', error: 'Invalid issue key or mitigation title.' });
      continue;
    }
    const dedupe = `${issueKey}:${title.toLowerCase()}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    valid.push({ issueKey, title });
  }
  if (items.length > limit) {
    rejected.push({ parent: 'batch', error: `Only the first ${limit} mitigation items were processed.` });
  }
  return { valid, rejected };
}
