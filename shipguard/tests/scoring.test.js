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
