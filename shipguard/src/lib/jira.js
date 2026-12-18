import api, { route } from '@forge/api';
import { normaliseIssue } from './scoring.js';
import { pickSubtaskType } from './subtask.js';
import { buildReleaseJql, normaliseIssueKey, normaliseProjectKeyStrict } from './validation.js';

const FIELDS = [
  'summary', 'issuetype', 'priority', 'status', 'assignee', 'updated',
  'duedate', 'labels', 'issuelinks', 'description', 'comment', 'fixVersions', 'subtasks',
];

export async function fetchReleaseIssues(projectKey, fixVersion) {
  const jql = buildReleaseJql(projectKey, fixVersion);
  const issues = [];
  let nextPageToken;
  do {
    const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jql, fields: FIELDS, maxResults: 100, nextPageToken }),
    });
    if (!res.ok) throw new Error(`Jira search failed (${res.status}): ${await res.text()}`);
    const data = await res.json();
    issues.push(...(data.issues || []).map(normaliseIssue));
    nextPageToken = data.nextPageToken;
  } while (nextPageToken && issues.length < 500);
  return issues;
}

export async function fetchProjectVersions(projectKey) {
  const project = normaliseProjectKeyStrict(projectKey);
  if (!project) throw new Error('A valid Jira project key is required, for example KAN.');
  const res = await api.asUser().requestJira(route`/rest/api/3/project/${project}/versions`);
  if (!res.ok) return [];
  const versions = await res.json();
  return (Array.isArray(versions) ? versions : [])
    .map((v) => ({ id: String(v.id), name: v.name, released: Boolean(v.released), archived: Boolean(v.archived) }))
    .filter((v) => v.name && !v.archived)
    .sort((a, b) => Number(a.released) - Number(b.released) || a.name.localeCompare(b.name));
}

export async function fetchIssue(issueKey) {
  const key = normaliseIssueKey(issueKey);
  if (!key) throw new Error('A valid Jira issue key is required, for example KAN-1.');
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${key}?fields=${FIELDS.join(',')}`,
  );
  if (!res.ok) throw new Error(`Jira issue fetch failed (${res.status})`);
  return normaliseIssue(await res.json());
}

const subtaskTypeCache = new Map();

async function subtaskTypeFor(projectKey) {
  if (subtaskTypeCache.has(projectKey)) return subtaskTypeCache.get(projectKey);
  let type = null;
  try {
    const res = await api.asUser().requestJira(
      route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes?maxResults=100`,
    );
    if (res.ok) {
      const data = await res.json();
      type = pickSubtaskType(data.issueTypes || data.values || []);
    }
  } catch { /* fall through to name attempts below */ }
  subtaskTypeCache.set(projectKey, type);
  return type;
}

async function existingSubtaskKey(parentKey, summary) {
  try {
    const res = await api.asUser().requestJira(
      route`/rest/api/3/issue/${parentKey}?fields=subtasks`,
    );
    if (!res.ok) return null;
    const data = await res.json();
    const match = (data.fields?.subtasks || []).find(
      (s) => (s.fields?.summary || '').trim() === summary,
    );
    return match?.key || null;
  } catch {
    return null;
  }
}

export async function createSubtask(parentKey, title) {
  const parent = normaliseIssueKey(parentKey);
  if (!parent) throw new Error('A valid parent issue key is required, for example KAN-1.');
  parentKey = parent;
  const projectKey = parentKey.split('-')[0];
  const summary = title.slice(0, 240).trim();
  // Idempotent: repeated clicks / agent calls must not duplicate subtasks.
  const existing = await existingSubtaskKey(parentKey, summary);
  if (existing) return { key: existing, existing: true };

  const type = await subtaskTypeFor(projectKey);
  // Prefer the discovered type id. If createmeta was unavailable, try both
  // spellings: "Subtask" (team-managed) then "Sub-task" (company-managed).
  const typeAttempts = type
    ? [{ id: String(type.id) }]
    : [{ name: 'Subtask' }, { name: 'Sub-task' }];

  let lastError = '';
  for (const issuetype of typeAttempts) {
    for (const withLabels of [true, false]) {
      const fields = {
        project: { key: projectKey },
        parent: { key: parentKey },
        summary,
        issuetype,
        ...(withLabels ? { labels: ['shipguard'] } : {}),
      };
      const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields }),
      });
      if (res.ok) return { key: (await res.json()).key, existing: false };
      lastError = `${res.status}: ${await res.text()}`;
      // Only retry without labels when labels were the problem.
      if (!/label/i.test(lastError)) break;
    }
  }
  throw new Error(`Subtask create failed for ${parentKey} (${lastError})`);
}

export async function postComment(issueKey, adf) {
  const key = normaliseIssueKey(issueKey);
  if (!key) throw new Error('A valid Jira issue key is required, for example KAN-1.');
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: adf }),
  });
  if (!res.ok) throw new Error(`Comment failed on ${key} (${res.status})`);
  return true;
}
