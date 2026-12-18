// ShipGuard scoring engine. Pure rules, no network, no AI key needed.
// Every deduction carries evidence, source, confidence, owner, and a concrete
// next action, so the verdict is never a black box.

export const RULES = [
  { id: 'critical-bug-unassigned', points: -18, label: 'Critical bug open with no owner' },
  { id: 'critical-bug', points: -10, label: 'Critical bug still open' },
  { id: 'incident-open', points: -12, label: 'Incident still open' },
  { id: 'blocked', points: -8, label: 'Issue is blocked (max -24)' },
  { id: 'overdue', points: -7, label: 'Issue is overdue (max -21)' },
  { id: 'missing-rollback', points: -6, label: 'Release work has no rollback plan (max -12)' },
  { id: 'release-notes', points: -5, label: 'Release notes not approved or missing (max -10)' },
  { id: 'stale', points: -5, label: 'No update for over 5 days (max -15)' },
  { id: 'missing-test-evidence', points: -4, label: 'Test evidence missing (max -12)' },
  { id: 'no-acceptance', points: -4, label: 'No acceptance criteria (max -12)' },
  { id: 'no-fix-version', points: -4, label: 'Issue is not in the selected fixVersion (max -12)' },
  { id: 'unassigned-open', points: -3, label: 'Open work has no owner (max -9)' },
  { id: 'no-test-notes', points: -3, label: 'Done but no test notes (max -9)' },
];

const CAPS = {
  blocked: -24, overdue: -21, stale: -15, 'no-acceptance': -12,
  'no-test-notes': -9, 'missing-test-evidence': -12,
  'missing-rollback': -12, 'release-notes': -10,
  'unassigned-open': -9, 'no-fix-version': -12,
};
const CRITICAL = new Set(['highest', 'critical', 'blocker']);

export function normaliseRuleConfig(config = {}) {
  const disabled = new Set(Array.isArray(config.disabled) ? config.disabled : []);
  const points = {};
  const warnings = [];
  for (const rule of RULES) {
    const raw = config.points?.[rule.id];
    if (raw === undefined || raw === null || raw === '') { points[rule.id] = rule.points; continue; }
    const value = Number(raw);
    if (!Number.isFinite(value)) {
      points[rule.id] = rule.points;
      warnings.push(`${rule.label}: "${raw}" is not a number, so the default ${rule.points} pts was used.`);
      continue;
    }
    const clean = Math.max(-30, Math.min(0, Math.round(value)));
    if (clean !== value) {
      warnings.push(`${rule.label}: ${value} pts was adjusted to ${clean} pts. Points must be a whole number between -30 and 0.`);
    }
    points[rule.id] = clean;
  }
  return {
    disabled: RULES.filter((r) => disabled.has(r.id)).map((r) => r.id),
    points,
    warnings,
  };
}

export function configuredRules(config = {}) {
  const clean = normaliseRuleConfig(config);
  return RULES.map((rule) => ({
    ...rule,
    points: clean.points[rule.id],
    enabled: !clean.disabled.includes(rule.id),
  }));
}

function isOpen(issue) {
  return (issue.statusCategory || 'new') !== 'done';
}

export function assessIssue(issue, now = Date.now(), options = {}) {
  const rules = configuredRules(options.ruleConfig);
  const byId = Object.fromEntries(rules.map((r) => [r.id, r]));
  const risks = [];
  const open = isOpen(issue);
  const priority = String(issue.priority || '').toLowerCase();
  const type = String(issue.type || '').toLowerCase();
  const labels = (issue.labels || []).map((l) => String(l).toLowerCase());
  const text = `${issue.summary || ''} ${issue.evidenceText || ''}`.toLowerCase();
  const updatedDays = issue.updatedAt
    ? Math.floor((now - new Date(issue.updatedAt).getTime()) / 86400000)
    : (issue.updatedDaysAgo ?? 0);
  const overdueDays = issue.dueDate
    ? Math.floor((now - new Date(issue.dueDate).getTime()) / 86400000)
    : 0;
  const releaseLike = labels.some((l) => /release|deploy|launch/.test(l))
    || /\b(release|deploy|deployment|launch|go live)\b/.test(text);

  const add = (ruleId, severity, evidence, action, source = 'Jira fields', confidence = 'high') => {
    const rule = byId[ruleId];
    if (!rule?.enabled || rule.points === 0) return;
    risks.push({
      ruleId, severity, points: rule.points,
      issueKey: issue.key, summary: issue.summary || '',
      owner: issue.assignee || 'Unassigned',
      evidence, action, source, confidence,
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
  if (open && (type === 'incident' || labels.includes('incident'))) {
    add('incident-open', 'critical',
      `${issue.key} is an open incident linked to this release.`,
      `Close or formally accept the risk on ${issue.key} with the incident lead.`);
  }
  if (open && issue.blocked) {
    add('blocked', 'high',
      `${issue.key} is marked blocked${issue.blockedBy ? ` by ${issue.blockedBy}` : ''}.`,
      `Name who can unblock ${issue.key} and set a date, or remove it from the release.`,
      issue.blockedBy ? 'Jira issue links' : 'Jira labels');
  }
  if (open && overdueDays > 0) {
    add('overdue', 'high',
      `${issue.key} was due ${overdueDays} day${overdueDays === 1 ? '' : 's'} ago and is still open.`,
      `Replan ${issue.key} honestly: new date, smaller scope, or out of the release.`);
  }
  if (open && releaseLike && issue.hasRollbackPlan === false) {
    add('missing-rollback', 'high',
      `${issue.key} looks like release work, but no rollback plan was found in its summary, description, comments, or labels.`,
      `Add a rollback plan to ${issue.key}: trigger, owner, steps, and data safety check.`,
      'Summary, description, comments, and labels', 'medium');
  }
  if (open && (/release notes/.test(text) || labels.includes('release-notes')) && issue.hasReleaseNotesApproved === false) {
    add('release-notes', 'medium',
      `${issue.key} mentions release notes, but approval was not found.`,
      `Get release notes for ${issue.key} approved and link the approved version.`,
      'Summary, description, comments, and labels', 'medium');
  }
  if (open && updatedDays > 5) {
    add('stale', 'medium',
      `${issue.key} has had no update for ${updatedDays} days.`,
      `Ask the owner of ${issue.key} for a status update or reassign it.`);
  }
  if (open && issue.hasTestNotes === false
    && (/\b(load test|test evidence|qa|regression|verification)\b/.test(text) || labels.some((l) => /test|qa/.test(l)))) {
    add('missing-test-evidence', 'medium',
      `${issue.key} needs test evidence, but none was found in its summary, description, comments, labels, or subtasks.`,
      `Attach test evidence to ${issue.key} or state clearly what is still untested.`,
      'Summary, description, comments, labels, and subtasks', 'medium');
  }
  if (open && ['story', 'task'].includes(type) && issue.hasAcceptanceCriteria === false) {
    add('no-acceptance', 'medium',
      `${issue.key} has no acceptance criteria found, so done cannot be checked.`,
      `Add acceptance criteria to ${issue.key} before it is counted as ready.`,
      issue.acceptanceEvidence?.source || 'Summary, description, comments, labels, and subtasks',
      issue.acceptanceEvidence?.confidence || 'medium');
  }
  if (options.fixVersion && Array.isArray(issue.fixVersions)
    && !issue.fixVersions.includes(options.fixVersion)) {
    add('no-fix-version', 'medium',
      `${issue.key} is not in selected fixVersion ${options.fixVersion}.`,
      `Add ${issue.key} to ${options.fixVersion} or remove it from this release check.`);
  }
  if (open && !issue.assignee && !(type === 'bug' && CRITICAL.has(priority))) {
    add('unassigned-open', 'medium',
      `${issue.key} is open with no owner.`,
      `Assign an owner to ${issue.key} or remove it from the release.`);
  }
  if (!open && issue.hasTestNotes === false) {
    add('no-test-notes', 'medium',
      `${issue.key} is marked done but has no test notes found.`,
      `Add test evidence to ${issue.key} or reopen it for verification.`,
      issue.testEvidence?.source || 'Description, comments, labels, and subtasks',
      issue.testEvidence?.confidence || 'medium');
  }
  return risks;
}

export function assessRelease(issues, now = Date.now(), options = {}) {
  const allRisks = issues.flatMap((i) => assessIssue(i, now, options));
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
  for (const risk of risks) risk.capped = risk.appliedPoints === 0 && risk.points < 0;
  const blockers = risks.filter((r) => r.appliedPoints < 0);
  const cappedRisks = risks.filter((r) => r.capped);
  const breakdown = configuredRules(options.ruleConfig).map((rule) => {
    const ruleRisks = risks.filter((r) => r.ruleId === rule.id);
    return {
      ...rule,
      count: ruleRisks.length,
      appliedPoints: ruleRisks.reduce((sum, r) => sum + r.appliedPoints, 0),
    };
  }).filter((r) => r.count > 0 || !r.enabled);
  const checklist = buildChecklist(blockers);
  // What fixing the top actions buys back. This turns a score into a plan:
  // a judge or team lead can see the fastest honest route to a better verdict.
  const projectedScore = Math.min(100, score - checklist.slice(0, 3)
    .reduce((sum, item) => sum + (item.appliedPoints || 0), 0));
  const ownerMap = new Map();
  for (const risk of blockers) {
    const entry = ownerMap.get(risk.owner) || { owner: risk.owner, risks: 0, points: 0, issues: new Set() };
    entry.risks += 1; entry.points += risk.appliedPoints; entry.issues.add(risk.issueKey);
    ownerMap.set(risk.owner, entry);
  }
  const ownerLoad = [...ownerMap.values()]
    .map((e) => ({ owner: e.owner, risks: e.risks, points: e.points, issues: [...e.issues] }))
    .sort((a, b) => a.points - b.points);
  const gate = (id, label, ruleIds, failText) => {
    const hits = blockers.filter((r) => ruleIds.includes(r.ruleId));
    return {
      id, label,
      status: hits.length === 0 ? 'pass' : hits.some((r) => r.severity === 'critical' || r.severity === 'high') ? 'fail' : 'warn',
      count: hits.length,
      detail: hits.length === 0 ? 'No evidence against this gate.' : failText(hits.length),
    };
  };
  const gates = [
    gate('critical', 'No critical bug or incident open', ['critical-bug-unassigned', 'critical-bug', 'incident-open'],
      (n) => `${n} critical risk${n === 1 ? '' : 's'} still open.`),
    gate('flow', 'Work is moving, not blocked or overdue', ['blocked', 'overdue', 'stale'],
      (n) => `${n} blocked, overdue, or stale item${n === 1 ? '' : 's'}.`),
    gate('rollback', 'Rollback plan is written down', ['missing-rollback'],
      (n) => `${n} release item${n === 1 ? '' : 's'} with no rollback plan found.`),
    gate('evidence', 'Test evidence and acceptance criteria exist', ['missing-test-evidence', 'no-acceptance', 'no-test-notes'],
      (n) => `${n} evidence gap${n === 1 ? '' : 's'} to close.`),
    gate('ownership', 'Every open item has an owner', ['unassigned-open', 'critical-bug-unassigned'],
      (n) => `${n} open item${n === 1 ? '' : 's'} with nobody accountable.`),
    gate('notes', 'Release notes are approved', ['release-notes'],
      (n) => `${n} release-notes item${n === 1 ? '' : 's'} not approved.`),
  ];
  return {
    score, verdict, risks, blockers, cappedRisks, breakdown, gates, ownerLoad,
    projectedScore,
    ruleWarnings: normaliseRuleConfig(options.ruleConfig).warnings,
    counts: {
      issues: issues.length,
      open: issues.filter(isOpen).length,
      done: issues.filter((i) => !isOpen(i)).length,
      critical: blockers.filter((r) => r.severity === 'critical').length,
      high: blockers.filter((r) => r.severity === 'high').length,
      medium: blockers.filter((r) => r.severity === 'medium').length,
      blocked: blockers.filter((r) => r.ruleId === 'blocked').length,
      unassigned: issues.filter((i) => isOpen(i) && !i.assignee).length,
      gatesPassed: gates.filter((g) => g.status === 'pass').length,
      gatesTotal: gates.length,
    },
    checklist,
  };
}

export function buildChecklist(risks) {
  const seen = new Set();
  const items = [];
  for (const risk of risks) {
    if (seen.has(risk.action)) continue;
    seen.add(risk.action);
    items.push({
      issueKey: risk.issueKey, title: risk.action,
      severity: risk.severity, owner: risk.owner,
      appliedPoints: risk.appliedPoints ?? risk.points,
    });
  }
  return items;
}

export function riskSummaryText(result, releaseName = 'this release') {
  const lines = [
    `ShipGuard verdict for ${releaseName}: ${result.verdict} (${result.score}/100).`,
    `${result.counts.open} open issues, ${result.counts.critical} critical risks, ${result.counts.blocked} blocked, ${result.counts.unassigned} unassigned.`,
  ];
  if (result.breakdown?.length) {
    lines.push('Score breakdown: ' + result.breakdown
      .filter((b) => b.appliedPoints < 0)
      .map((b) => `${b.label} ${b.appliedPoints}`)
      .join('; ') + '.');
  }
  if (result.gates?.length) {
    lines.push(`Release gates passed: ${result.counts.gatesPassed} of ${result.counts.gatesTotal}.`);
  }
  if (result.projectedScore > result.score) {
    lines.push(`Fixing the top 3 actions would lift the score to about ${result.projectedScore}/100.`);
  }
  for (const risk of (result.blockers || result.risks).slice(0, 5)) {
    lines.push(`- ${risk.evidence} Owner: ${risk.owner}. Next: ${risk.action}`);
  }
  if ((result.blockers || result.risks).length === 0) lines.push('No release risks found by the current rules.');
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

function evidenceFrom(parts, patterns, negativePatterns = []) {
  for (const [source, text] of parts) {
    if (negativePatterns.some((pattern) => pattern.test(text))) continue;
    if (patterns.some((pattern) => pattern.test(text))) {
      return { found: true, source, confidence: source === 'Labels' ? 'medium' : 'high' };
    }
  }
  return { found: false, source: parts.map(([source]) => source).join(', '), confidence: 'medium' };
}

// Normalise a raw Jira REST issue into the shape the engine uses.
export function normaliseIssue(raw) {
  const f = raw.fields || {};
  const summary = f.summary || '';
  const description = JSON.stringify(f.description || '').toLowerCase();
  const comments = JSON.stringify(f.comment?.comments || []).toLowerCase();
  const labels = (f.labels || []).map((l) => String(l).toLowerCase());
  const subtasks = JSON.stringify(f.subtasks || []).toLowerCase();
  const links = JSON.stringify(f.issuelinks || []).toLowerCase();
  const parts = [
    ['Summary', summary.toLowerCase()],
    ['Description', description],
    ['Comments', comments],
    ['Labels', labels.join(' ')],
    ['Subtasks', subtasks],
    ['Linked issues', links],
  ];
  const acceptanceEvidence = evidenceFrom(parts, [
    /acceptance criteria/, /\bac\s*:/, /given\b.*\bwhen\b.*\bthen\b/,
    /definition of done/, /done when/, /should be able to/, /user can\b/,
  ], [/acceptance criteria (missing|not|none)/, /no acceptance criteria/]);
  const testEvidence = evidenceFrom(parts, [
    /test(ed|ing)?\s+(notes|evidence|result|report)/, /qa passed/, /verified/,
    /regression (passed|complete)/, /load test (passed|complete|result)/,
    /screenshot/, /screen recording/, /test-evidence/, /qa-passed/,
  ], [/(test|load test) evidence missing/, /no test (evidence|notes)/, /not tested/, /qa not/]);
  const rollbackEvidence = evidenceFrom(parts, [
    /rollback plan/, /roll back/, /revert plan/, /rollback-plan/,
  ], [/rollback (plan )?(missing|not|none)/, /no rollback/]);
  const releaseNotesEvidence = evidenceFrom(parts, [
    /release notes approved/, /approved release notes/, /release-notes-approved/,
  ]);
  const blockedLink = (f.issuelinks || []).find(
    (l) => /block/i.test(l.type?.inward || '') && l.inwardIssue,
  );
  return {
    key: raw.key,
    summary,
    type: f.issuetype?.name || '',
    priority: f.priority?.name || '',
    statusCategory: f.status?.statusCategory?.key || 'new',
    assignee: f.assignee?.displayName || null,
    updatedAt: f.updated || null,
    dueDate: f.duedate || null,
    labels: f.labels || [],
    fixVersions: (f.fixVersions || []).map((v) => v.name).filter(Boolean),
    blocked: labels.includes('blocked') || Boolean(blockedLink),
    blockedBy: blockedLink?.inwardIssue?.key || null,
    hasAcceptanceCriteria: acceptanceEvidence.found,
    acceptanceEvidence,
    hasTestNotes: testEvidence.found,
    testEvidence,
    hasRollbackPlan: rollbackEvidence.found,
    rollbackEvidence,
    hasReleaseNotesApproved: releaseNotesEvidence.found,
    releaseNotesEvidence,
    evidenceText: parts.map(([, text]) => text).join(' ').slice(0, 4000),
  };
}
