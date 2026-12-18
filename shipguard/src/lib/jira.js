import api, { route } from '@forge/api';
import { normaliseIssue } from './scoring.js';

const FIELDS = [
  'summary', 'issuetype', 'priority', 'status', 'assignee', 'updated',
  'duedate', 'labels', 'issuelinks', 'description', 'comment', 'fixVersions',
];

export async function fetchReleaseIssues(projectKey, fixVersion) {
  const jql = fixVersion
    ? `project = "${projectKey}" AND fixVersion = "${fixVersion}" ORDER BY priority DESC`
    : `project = "${projectKey}" AND (statusCategory != Done OR updated >= -14d) ORDER BY priority DESC`;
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

export async function fetchIssue(issueKey) {
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=${FIELDS.join(',')}`,
  );
  if (!res.ok) throw new Error(`Jira issue fetch failed (${res.status})`);
  return normaliseIssue(await res.json());
}

export async function createSubtask(parentKey, title) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        project: { key: parentKey.split('-')[0] },
        parent: { key: parentKey },
        summary: title.slice(0, 240),
        issuetype: { name: 'Sub-task' },
        labels: ['shipguard'],
      },
    }),
  });
  if (!res.ok) throw new Error(`Subtask create failed for ${parentKey} (${res.status}): ${await res.text()}`);
  const data = await res.json();
  return data.key;
}

export async function postComment(issueKey, adf) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: adf }),
  });
  if (!res.ok) throw new Error(`Comment failed on ${issueKey} (${res.status})`);
  return true;
}
