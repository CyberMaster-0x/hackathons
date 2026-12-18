import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assessRelease, assessIssue, buildChecklist, riskSummaryText, toAdf, normaliseIssue,
} from '../src/lib/scoring.js';

const NOW = new Date('2026-12-18T12:00:00Z').getTime();
const base = {
  key: 'PAY-1', summary: 'Task', type: 'Task', priority: 'Medium',
  statusCategory: 'indeterminate', assignee: 'Ada', labels: [],
  hasAcceptanceCriteria: true, hasTestNotes: true,
  updatedAt: '2026-12-17T12:00:00Z',
};

test('clean release ships with 100', () => {
  const r = assessRelease([{ ...base }, { ...base, key: 'PAY-2', statusCategory: 'done' }], NOW);
  assert.equal(r.score, 100);
  assert.equal(r.verdict, 'Ship it');
  assert.equal(r.risks.length, 0);
});

test('critical unassigned bug is the biggest deduction', () => {
  const risks = assessIssue(
    { ...base, type: 'Bug', priority: 'Highest', assignee: null, summary: 'Payment fails' }, NOW);
  assert.equal(risks[0].ruleId, 'critical-bug-unassigned');
  assert.equal(risks[0].points, -18);
  assert.match(risks[0].evidence, /nobody owns it/);
});

test('design example release scores do not ship', () => {
  const issues = [
    { ...base, key: 'PAY-101', type: 'Bug', priority: 'Highest', assignee: null, summary: 'Card payment fails at checkout' },
    { ...base, key: 'PAY-98', blocked: true, blockedBy: 'PAY-90', summary: 'Refund flow' },
    { ...base, key: 'PAY-87', blocked: true, summary: 'Invoice export', updatedAt: '2026-12-10T12:00:00Z' },
    { ...base, key: 'PAY-76', type: 'Story', hasAcceptanceCriteria: false, summary: 'New pricing page' },
    { ...base, key: 'PAY-65', statusCategory: 'done', hasTestNotes: false, summary: 'Login fix' },
    { ...base, key: 'PAY-54', dueDate: '2026-12-15', summary: 'Tax report' },
  ];
  const r = assessRelease(issues, NOW);
  assert.equal(r.verdict, 'Do not ship yet');
  assert.ok(r.score < 55, `score ${r.score}`);
  assert.equal(r.risks[0].issueKey, 'PAY-101');
  assert.ok(r.checklist.length >= 5);
});

test('per-rule caps stop one noisy rule burying the verdict', () => {
  const issues = Array.from({ length: 10 }, (_, i) => ({
    ...base, key: `PAY-${i}`, blocked: true,
  }));
  const r = assessRelease(issues, NOW);
  assert.equal(r.score, 76); // blocked capped at -24
});

test('stale, overdue, acceptance and test-note rules fire', () => {
  const risks = assessIssue({
    ...base, type: 'Story', hasAcceptanceCriteria: false,
    updatedAt: '2026-12-01T12:00:00Z', dueDate: '2026-12-10',
  }, NOW);
  const ids = risks.map((r) => r.ruleId);
  assert.ok(ids.includes('stale') && ids.includes('overdue') && ids.includes('no-acceptance'));
  const done = assessIssue({ ...base, statusCategory: 'done', hasTestNotes: false }, NOW);
  assert.equal(done[0].ruleId, 'no-test-notes');
});

test('checklist dedupes and summary cites evidence', () => {
  const r = assessRelease([
    { ...base, type: 'Bug', priority: 'Critical', assignee: null },
  ], NOW);
  assert.equal(buildChecklist(r.risks).length, 1);
  const text = riskSummaryText(r, 'Friday release');
  assert.match(text, /ShipGuard verdict for Friday release/);
  assert.match(text, /PAY-1/);
  const adf = toAdf(text);
  assert.equal(adf.type, 'doc');
  assert.ok(adf.content.length >= 2);
});

test('normaliseIssue reads raw Jira fields', () => {
  const issue = normaliseIssue({
    key: 'PAY-9',
    fields: {
      summary: 'Checkout bug', issuetype: { name: 'Bug' }, priority: { name: 'Highest' },
      status: { statusCategory: { key: 'new' } }, assignee: null,
      updated: '2026-12-17T00:00:00.000Z', labels: ['blocked'],
      description: { content: [{ content: [{ text: 'Acceptance criteria: works' }] }] },
    },
  });
  assert.equal(issue.type, 'Bug');
  assert.equal(issue.blocked, true);
  assert.equal(issue.hasAcceptanceCriteria, true);
  assert.equal(issue.assignee, null);
});

import { pickSubtaskType, normaliseProjectKey } from '../src/lib/subtask.js';

test('subtask type is discovered, not guessed by spelling', () => {
  // Team-managed KAN: type named "Subtask"
  assert.equal(pickSubtaskType([
    { id: '10001', name: 'Task', subtask: false },
    { id: '10002', name: 'Subtask', subtask: true },
  ]).id, '10002');
  // Company-managed: type named "Sub-task"
  assert.equal(pickSubtaskType([
    { id: '5', name: 'Sub-task', subtask: true },
  ]).id, '5');
  assert.equal(pickSubtaskType([{ id: '1', name: 'Task', subtask: false }]), null);
});

test('Rovo project key is normalised and validated', () => {
  assert.equal(normaliseProjectKey(' kan '), 'KAN');
  assert.equal(normaliseProjectKey('PAY'), 'PAY');
  assert.equal(normaliseProjectKey(''), null);
  assert.equal(normaliseProjectKey('KAN-4'), null);
  assert.equal(normaliseProjectKey(undefined), null);
});

import { normaliseRuleConfig, configuredRules } from '../src/lib/scoring.js';
import {
  buildReleaseJql, escapeJqlString, normaliseIssueKey, validateMitigationItems,
} from '../src/lib/validation.js';

test('fixVersion scope flags issues outside the selected release', () => {
  const risks = assessIssue({ ...base, fixVersions: ['v1.0'] }, NOW, { fixVersion: 'v2.0' });
  assert.ok(risks.some((r) => r.ruleId === 'no-fix-version'));
  const ok = assessIssue({ ...base, fixVersions: ['v2.0'] }, NOW, { fixVersion: 'v2.0' });
  assert.equal(ok.some((r) => r.ruleId === 'no-fix-version'), false);
});

test('rule config can disable rules and adjust points safely', () => {
  const config = normaliseRuleConfig({
    disabled: ['blocked', 'not-a-rule'],
    points: { stale: -99, overdue: 10, 'no-acceptance': -2.4 },
  });
  assert.deepEqual(config.disabled, ['blocked']);
  assert.equal(config.points.stale, -30);
  assert.equal(config.points.overdue, 0);
  assert.equal(config.points['no-acceptance'], -2);
  const risks = assessIssue({ ...base, blocked: true, updatedAt: '2026-12-01T12:00:00Z' }, NOW, { ruleConfig: config });
  assert.equal(risks.some((r) => r.ruleId === 'blocked'), false);
  assert.equal(risks.find((r) => r.ruleId === 'stale').points, -30);
  assert.equal(configuredRules(config).find((r) => r.id === 'blocked').enabled, false);
});

test('broader evidence signals fire with source and confidence', () => {
  const issue = normaliseIssue({
    key: 'KAN-6',
    fields: {
      summary: 'Release notes not approved',
      issuetype: { name: 'Task' }, priority: { name: 'Medium' },
      status: { statusCategory: { key: 'new' } }, assignee: null,
      updated: '2026-12-17T00:00:00.000Z', labels: [], fixVersions: [{ name: 'v2.0' }],
      description: { content: [{ content: [{ text: 'Load test evidence missing. Deployment Friday.' }] }] },
    },
  });
  const ids = assessIssue(issue, NOW, { fixVersion: 'v2.0' }).map((r) => r.ruleId);
  assert.ok(ids.includes('release-notes'));
  assert.ok(ids.includes('missing-test-evidence'));
  assert.ok(ids.includes('missing-rollback'));
  assert.ok(ids.includes('unassigned-open'));
  const risk = assessIssue(issue, NOW)[0];
  assert.ok(risk.source && risk.confidence && risk.owner);
});

test('evidence can come from comments labels and subtasks', () => {
  const issue = normaliseIssue({
    key: 'KAN-7',
    fields: {
      summary: 'Checkout', issuetype: { name: 'Story' }, priority: { name: 'Medium' },
      status: { statusCategory: { key: 'done' } },
      assignee: { displayName: 'Ada' }, updated: '2026-12-17T00:00:00.000Z',
      labels: ['qa-passed'],
      comment: { comments: [{ body: 'Given a card, when paying, then receipt shows.' }] },
      subtasks: [{ fields: { summary: 'Rollback plan checked' } }],
    },
  });
  assert.equal(issue.hasAcceptanceCriteria, true);
  assert.equal(issue.hasTestNotes, true);
  assert.equal(issue.hasRollbackPlan, true);
});

test('JQL building escapes fixVersion and validates project', () => {
  assert.equal(escapeJqlString('v"2\\x'), 'v\\"2\\\\x');
  assert.match(buildReleaseJql('kan', 'v"2'), /project = "KAN" AND fixVersion = "v\\"2"/);
  assert.throws(() => buildReleaseJql('KAN-1', null), /valid Jira project key/);
});

test('mitigation validation rejects bad items, dedupes, and caps batch', () => {
  const items = [
    { issueKey: 'kan-6', title: 'Add acceptance criteria to KAN-6' },
    { issueKey: 'KAN-6', title: 'Add acceptance criteria to KAN-6' },
    { issueKey: 'bad', title: 'Nope nope nope' },
    { issueKey: 'KAN-7', title: 'short' },
    ...Array.from({ length: 12 }, (_, i) => ({ issueKey: `KAN-${i + 10}`, title: `Mitigation action number ${i}` })),
  ];
  const { valid, rejected } = validateMitigationItems(items, 10);
  assert.equal(valid.length, 7);
  assert.ok(rejected.length >= 3);
  assert.equal(normaliseIssueKey(' kan-6 '), 'KAN-6');
  assert.equal(normaliseIssueKey('KAN'), null);
});

test('score breakdown explains deductions', () => {
  const r = assessRelease([{ ...base, blocked: true, assignee: null }], NOW);
  assert.ok(r.breakdown.some((b) => b.id === 'blocked' && b.appliedPoints === -8));
  assert.match(riskSummaryText(r, 'v2.0'), /Score breakdown/);
});

import { parseRovoPayload, extractProjectKey, extractIssueKey } from '../src/lib/rovo.js';
import { normaliseFixVersion } from '../src/lib/validation.js';

test('Rovo payload: LLM spellings of project and version are accepted', () => {
  assert.equal(parseRovoPayload({ projectKey: ' kan ' }).projectKey, 'KAN');
  assert.equal(parseRovoPayload({ projectKey: 'project KAN' }).projectKey, 'KAN');
  assert.equal(parseRovoPayload({ projectKey: 'KAN-6' }).projectKey, 'KAN');
  assert.equal(parseRovoPayload({ project: 'KAN' }).projectKey, 'KAN');
  assert.equal(parseRovoPayload({ inputs: { project_key: 'kan', version: 'v2.0' } }).fixVersion, 'v2.0');
  // "null" must never scope JQL to a non-existent version (false 100/100).
  for (const v of ['null', 'none', 'undefined', '', 'all open work', null, undefined]) {
    assert.equal(normaliseFixVersion(v), null, String(v));
    assert.equal(parseRovoPayload({ projectKey: 'KAN', fixVersion: v }).fixVersion, null);
  }
  assert.equal(normaliseFixVersion({ name: 'v2.0' }), 'v2.0');
  assert.equal(normaliseFixVersion('"v2.0"'), 'v2.0');
});

test('Rovo payload: project comes from Jira context when omitted', () => {
  assert.equal(parseRovoPayload({ context: { jira: { projectKey: 'KAN' } } }).projectKey, 'KAN');
  assert.equal(parseRovoPayload({ context: { jira: { url: 'https://x.atlassian.net/jira/software/projects/KAN/boards/2' } } }).projectKey, 'KAN');
  const fromIssue = parseRovoPayload({ context: { jira: { url: 'https://x.atlassian.net/browse/KAN-6' } } });
  assert.equal(fromIssue.issueKey, 'KAN-6');
  assert.equal(fromIssue.projectKey, 'KAN');
  // Post-summary needs only the issue; project is derived from it.
  const post = parseRovoPayload({ issueKey: 'see kan-6 please' });
  assert.equal(post.issueKey, 'KAN-6');
  assert.equal(post.projectKey, 'KAN');
});

test('Rovo payload: missing or nonsense project is null, never guessed', () => {
  assert.equal(parseRovoPayload({}).projectKey, null);
  assert.equal(parseRovoPayload(null).projectKey, null);
  assert.equal(parseRovoPayload({ projectKey: 'what will block the friday release please' }).projectKey, null);
  assert.equal(extractProjectKey('A'), null); // agrees with strict JQL validation
  assert.equal(extractIssueKey('KAN'), null);
  assert.equal(normaliseProjectKey('A'), null);
  assert.equal(normaliseProjectKey('ABCDEFGHIJKLMNOPQRSTU'), null);
});

test('dashboard gates, owner load, projection and capped risks', () => {
  const issues = [
    { ...base, key: 'PAY-1', type: 'Bug', priority: 'Highest', assignee: null, summary: 'Payment fails' },
    ...Array.from({ length: 6 }, (_, i) => ({ ...base, key: `PAY-${i + 2}`, blocked: true, assignee: 'Ada' })),
  ];
  const r = assessRelease(issues, NOW);
  assert.equal(r.counts.gatesTotal, 6);
  assert.ok(r.gates.find((g) => g.id === 'critical').status === 'fail');
  assert.ok(r.gates.find((g) => g.id === 'notes').status === 'pass');
  assert.ok(r.projectedScore > r.score);
  assert.ok(r.ownerLoad[0].points <= r.ownerLoad.at(-1).points);
  // Blocked cap is -24: later blocked risks are capped at 0 and must not
  // be presented as score blockers or turned into checklist subtasks.
  assert.ok(r.cappedRisks.length > 0);
  assert.ok(r.blockers.every((b) => b.appliedPoints < 0));
  assert.ok(r.checklist.every((c) => c.appliedPoints < 0));
  assert.match(riskSummaryText(r, 'Friday'), /Release gates passed/);
});

test('rule point adjustments are reported, never silent', () => {
  const config = normaliseRuleConfig({ points: { blocked: 31, stale: -1.5, overdue: 'abc' } });
  assert.equal(config.points.blocked, 0);
  assert.equal(config.points.stale, -1);
  assert.equal(config.warnings.length, 3);
  const r = assessRelease([{ ...base, blocked: true }], NOW, { ruleConfig: { points: { blocked: 31 } } });
  assert.ok(r.ruleWarnings.some((w) => /adjusted to 0/.test(w)));
});
