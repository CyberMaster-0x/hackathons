// Pure validation helpers. No network, fully unit tested.

export function normaliseProjectKeyStrict(value) {
  const key = String(value || '').trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]{1,19}$/.test(key) ? key : null;
}

export function normaliseIssueKey(value) {
  const key = String(value || '').trim().toUpperCase();
  return /^[A-Z][A-Z0-9_]{1,19}-\d+$/.test(key) ? key : null;
}

export function normaliseFixVersion(value) {
  const version = String(value || '').trim();
  if (!version) return null;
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
