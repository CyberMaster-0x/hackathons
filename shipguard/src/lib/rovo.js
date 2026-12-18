// Pure Rovo payload parsing. No network, fully unit tested.
//
// Rovo action inputs come from an LLM, not a form. In practice it passes
// things like projectKey: "kan", "project KAN", or even an issue key
// ("KAN-6") when asked about a release, fixVersion: "null" / "none" when
// there is no version, and it may omit the project key entirely when the
// user is already looking at a Jira project or issue (the identifiers are
// then in payload.context). Strict form-style validation made the agent
// fail on all of those, so parse tolerantly here and validate strictly
// only after extraction.

import { normaliseFixVersion, normaliseIssueKey, normaliseProjectKeyStrict } from './validation.js';

const PROJECT_KEY_RE = /\b([A-Za-z][A-Za-z0-9_]{1,19})\b/;
const ISSUE_KEY_RE = /\b([A-Za-z][A-Za-z0-9_]{1,19}-\d+)\b/;

export function extractIssueKey(value) {
  if (value && typeof value === 'object') {
    return extractIssueKey(value.key || value.issueKey || value.url || value.self);
  }
  const match = String(value || '').match(ISSUE_KEY_RE);
  return match ? normaliseIssueKey(match[1]) : null;
}

export function extractProjectKey(value) {
  if (value && typeof value === 'object') {
    return extractProjectKey(value.key || value.projectKey || value.url || value.self);
  }
  const text = String(value || '').trim();
  if (!text) return null;
  // An issue key or browse URL identifies its project: KAN-6 -> KAN.
  const issue = extractIssueKey(text);
  if (issue) return issue.split('-')[0];
  // Project URL: /projects/KAN/... or /jira/software/projects/KAN/...
  const fromUrl = text.match(/\/projects\/([A-Za-z][A-Za-z0-9_]{1,19})(?:[/?#]|$)/);
  if (fromUrl) return normaliseProjectKeyStrict(fromUrl[1]);
  // Strip filler the LLM adds: "project KAN", "the KAN project", quotes.
  const cleaned = text
    .replace(/^["'`]+|["'`.,;:!?]+$/g, '')
    .replace(/^(?:the\s+)?project(?:\s+key)?\s*[:=]?\s*/i, '')
    .replace(/\s+project$/i, '')
    .trim();
  const direct = normaliseProjectKeyStrict(cleaned);
  if (direct) return direct;
  // Last resort: a single key-like token in a short phrase. Refuse long
  // sentences so we never guess a project out of unrelated prose.
  if (cleaned.split(/\s+/).length <= 3) {
    const match = cleaned.match(PROJECT_KEY_RE);
    if (match) return normaliseProjectKeyStrict(match[1]);
  }
  return null;
}

function firstDefined(...values) {
  return values.find((v) => v !== undefined && v !== null && v !== '');
}

// Normalise whatever shape the Rovo runtime / LLM produced into
// { projectKey, issueKey, fixVersion, ruleConfig }. projectKey and
// issueKey are null when they genuinely cannot be determined; callers
// then ask the user instead of guessing.
export function parseRovoPayload(payload = {}) {
  const root = payload && typeof payload === 'object' ? payload : {};
  const inputs = (root.inputs && typeof root.inputs === 'object' && root.inputs)
    || (root.arguments && typeof root.arguments === 'object' && root.arguments)
    || (root.payload && typeof root.payload === 'object' && root.payload)
    || root;
  const context = root.context || inputs.context || {};
  const jira = context.jira || {};
  const extension = context.extension || {};

  const issueKey = extractIssueKey(firstDefined(
    inputs.issueKey, inputs.issue_key, inputs.issue,
    jira.issueKey, jira.issue, extension.issue,
    jira.url, context.url,
  ));

  const projectKey = extractProjectKey(firstDefined(
    inputs.projectKey, inputs.project_key, inputs.project, inputs.key,
    jira.projectKey, jira.project, extension.project,
    issueKey, jira.url, context.url,
  ));

  const fixVersion = normaliseFixVersion(firstDefined(
    inputs.fixVersion, inputs.fix_version, inputs.version,
    inputs.release, inputs.releaseVersion,
  ));

  return { projectKey, issueKey, fixVersion, ruleConfig: inputs.ruleConfig };
}
