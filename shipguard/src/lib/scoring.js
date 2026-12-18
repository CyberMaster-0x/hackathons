// ShipGuard scoring engine. Pure rules, no network, no AI key needed.
// Every deduction carries evidence and a concrete next action, so the
// verdict is never a black box.

export const RULES = [
  { id: 'critical-bug-unassigned', points: -18, label: 'Critical bug open with no owner' },
  { id: 'critical-bug', points: -10, label: 'Critical bug still open' },
  { id: 'incident-open', points: -12, label: 'Incident still open' },
  { id: 'blocked', points: -8, label: 'Issue is blocked (max -24)' },
  { id: 'overdue', points: -7, label: 'Issue is overdue (max -21)' },
  { id: 'stale', points: -5, label: 'No update for over 5 days (max -15)' },
  { id: 'no-acceptance', points: -4, label: 'No acceptance criteria (max -12)' },
  { id: 'no-test-notes', points: -3, label: 'Done but no test notes (max -9)' },
];

const CAPS = { blocked: -24, overdue: -21, stale: -15, 'no-acceptance': -12, 'no-test-notes': -9 };
const CRITICAL = new Set(['highest', 'critical', 'blocker']);

function isOpen(issue) {
  return (issue.statusCategory || 'new') !== 'done';
}

export function assessIssue(issue, now = Date.now()) {
  const risks = [];
  const open = isOpen(issue);
  const priority = String(issue.priority || '').toLowerCase();
  const type = String(issue.type || '').toLowerCase();
  const updatedDays = issue.updatedAt
    ? Math.floor((now - new Date(issue.updatedAt).getTime()) / 86400000)
    : (issue.updatedDaysAgo ?? 0);
  const overdueDays = issue.dueDate
    ? Math.floor((now - new Date(issue.dueDate).getTime()) / 86400000)
    : 0;

  const add = (ruleId, severity, evidence, action) => {
    const rule = RULES.find((r) => r.id === ruleId);
    risks.push({
      ruleId, severity, points: rule.points,
      issueKey: issue.key, summary: issue.summary || '',
      owner: issue.assignee || 'Unassigned',
      evidence, action,
    });
  };

  if (open && type === 'bug' && CRITICAL.has(priority)) {
    if (!issue.assignee) {
      add('critical-bug-unassigned', 'critical',
        `${issue.key} is a ${issue.priority} priority bug, still open, and nobody owns it.`,
        `Assign an owner to ${issue.key} today and agree a fix or a rollback plan.`);
    } else {
      add('critical-bug', 'critical',
        `${issue.key} is a ${issue.priority} priority bug and still open.`,
        `Confirm the fix plan and test evidence for ${issue.key} before release.`);
    }
  }
  if (open && (type === 'incident' || (issue.labels || []).includes('incident'))) {
    add('incident-open', 'critical',
      `${issue.key} is an open incident linked to this release.`,
      `Close or formally accept the risk on ${issue.key} with the incident lead.`);
  }
  if (open && issue.blocked) {
    add('blocked', 'high',
      `${issue.key} is marked blocked${issue.blockedBy ? ` by ${issue.blockedBy}` : ''}.`,
      `Name who can unblock ${issue.key} and set a date, or remove it from the release.`);
  }
  if (open && overdueDays > 0) {
    add('overdue', 'high',
      `${issue.key} was due ${overdueDays} day${overdueDays === 1 ? '' : 's'} ago and is still open.`,
      `Replan ${issue.key} honestly: new date, smaller scope, or out of the release.`);
  }
  if (open && updatedDays > 5) {
    add('stale', 'medium',
      `${issue.key} has had no update for ${updatedDays} days.`,
      `Ask the owner of ${issue.key} for a status update or reassign it.`);
  }
  if (open && ['story', 'task'].includes(type) && issue.hasAcceptanceCriteria === false) {
    add('no-acceptance', 'medium',
      `${issue.key} has no acceptance criteria, so done cannot be checked.`,
      `Add acceptance criteria to ${issue.key} before it is counted as ready.`);
  }
  if (!open && issue.hasTestNotes === false) {
    add('no-test-notes', 'medium',
      `${issue.key} is marked done but has no test notes.`,
      `Add test evidence to ${issue.key} or reopen it for verification.`);
  }
  return risks;
}

export function assessRelease(issues, now = Date.now()) {
  const allRisks = issues.flatMap((i) => assessIssue(i, now));
  // Apply per-rule caps so one noisy rule cannot bury the verdict.
  const usedByRule = {};
  let score = 100;
  for (const risk of [...allRisks].sort((a, b) => a.points - b.points)) {
    const cap = CAPS[risk.ruleId];
    const used = usedByRule[risk.ruleId] || 0;
    let applied = risk.points;
    if (cap !== undefined) applied = Math.max(risk.points, cap - used);
    if (applied > 0) applied = 0;
    risk.appliedPoints = applied;
    usedByRule[risk.ruleId] = used + applied;
    score += applied;
  }
  score = Math.max(0, Math.min(100, score));
  const verdict = score >= 80 ? 'Ship it' : score >= 55 ? 'Ship with caution' : 'Do not ship yet';
  const risks = allRisks.sort((a, b) => a.appliedPoints - b.appliedPoints);
  return {
    score, verdict, risks,
    counts: {
      issues: issues.length,
      open: issues.filter(isOpen).length,
      critical: risks.filter((r) => r.severity === 'critical').length,
      blocked: risks.filter((r) => r.ruleId === 'blocked').length,
      unassigned: issues.filter((i) => isOpen(i) && !i.assignee).length,
    },
    checklist: buildChecklist(risks),
  };
}

export function buildChecklist(risks) {
  const seen = new Set();
  const items = [];
  for (const risk of risks) {
    if (seen.has(risk.action)) continue;
    seen.add(risk.action);
    items.push({ issueKey: risk.issueKey, title: risk.action, severity: risk.severity });
  }
  return items;
}

export function riskSummaryText(result, releaseName = 'this release') {
  const lines = [
    `ShipGuard verdict for ${releaseName}: ${result.verdict} (${result.score}/100).`,
    `${result.counts.open} open issues, ${result.counts.critical} critical risks, ${result.counts.blocked} blocked.`,
  ];
  for (const risk of result.risks.slice(0, 5)) {
    lines.push(`- ${risk.evidence} Next: ${risk.action}`);
  }
  if (result.risks.length === 0) lines.push('No release risks found by the current rules.');
  return lines.join('\n');
}

export function toAdf(text) {
  return {
    type: 'doc', version: 1,
    content: text.split('\n').map((line) => ({
      type: 'paragraph',
      content: line ? [{ type: 'text', text: line }] : [],
    })),
  };
}

// Normalise a raw Jira REST issue into the shape the engine uses.
export function normaliseIssue(raw) {
  const f = raw.fields || {};
  const description = JSON.stringify(f.description || '').toLowerCase();
  const comments = JSON.stringify(f.comment?.comments || []).toLowerCase();
  return {
    key: raw.key,
    summary: f.summary || '',
    type: f.issuetype?.name || '',
    priority: f.priority?.name || '',
    statusCategory: f.status?.statusCategory?.key || 'new',
    assignee: f.assignee?.displayName || null,
    updatedAt: f.updated || null,
    dueDate: f.duedate || null,
    labels: f.labels || [],
    blocked: (f.labels || []).includes('blocked')
      || (f.issuelinks || []).some((l) => /block/i.test(l.type?.inward || '') && l.inwardIssue),
    blockedBy: (f.issuelinks || []).find((l) => l.inwardIssue)?.inwardIssue?.key || null,
    hasAcceptanceCriteria: /acceptance criteria|given .* when .* then/.test(description),
    hasTestNotes: /test(ed|ing)? (notes|evidence|result)|verified|qa passed/.test(description + comments),
  };
}
