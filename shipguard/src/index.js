import ResolverModule from '@forge/resolver';
import { assessRelease, assessIssue, configuredRules, riskSummaryText, toAdf } from './lib/scoring.js';
import { fetchReleaseIssues, fetchIssue, fetchProjectVersions, createSubtask, postComment } from './lib/jira.js';
import { normaliseProjectKey } from './lib/subtask.js';
import { normaliseFixVersion, normaliseIssueKey, validateMitigationItems } from './lib/validation.js';

// @forge/resolver is CommonJS. Under ESM ("type": "module") the default
// import is the whole namespace object ({ default: Resolver, makeResolver }),
// so `new Resolver()` throws "out_namespaceObject is not a constructor"
// in the deployed bundle. Unwrap the real class either way.
const Resolver = ResolverModule.default ?? ResolverModule;
const resolver = new Resolver();

async function releaseRisk(projectKey, fixVersion, ruleConfig) {
  const project = normaliseProjectKey(projectKey);
  if (!project) throw new Error('A valid Jira project key is required, for example KAN.');
  const version = normaliseFixVersion(fixVersion);
  const issues = await fetchReleaseIssues(project, version);
  const result = assessRelease(issues, Date.now(), { fixVersion: version, ruleConfig });
  return {
    ...result,
    rules: configuredRules(ruleConfig),
    projectKey: project,
    fixVersion: version,
    scope: version ? `fixVersion ${version}` : 'All open work and work done in the last 14 days',
  };
}

resolver.define('getReleaseRisk', async ({ context, payload }) => {
  const projectKey = payload?.projectKey || context?.extension?.project?.key;
  if (!projectKey) throw new Error('No project in context. Open ShipGuard from a Jira project page.');
  const [result, versions] = await Promise.all([
    releaseRisk(projectKey, payload?.fixVersion, payload?.ruleConfig),
    fetchProjectVersions(projectKey).catch(() => []),
  ]);
  return { ...result, versions };
});

resolver.define('getIssueRisk', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  if (!issueKey) throw new Error('No issue in context.');
  const issue = await fetchIssue(issueKey);
  const risks = assessIssue(issue);
  return { issue, risks, checklist: risks.map((r) => ({ issueKey: r.issueKey, title: r.action, owner: r.owner })) };
});

async function createChecklist(items) {
  const { valid, rejected } = validateMitigationItems(items, 10);
  const created = [];
  const existing = [];
  const failed = [...rejected];
  for (const item of valid) {
    try {
      const result = await createSubtask(item.issueKey, item.title);
      (result.existing ? existing : created).push({ parent: item.issueKey, key: result.key });
    } catch (e) {
      failed.push({ parent: item.issueKey, error: String(e.message || e) });
    }
  }
  return { created, existing, failed };
}

resolver.define('createChecklist', async ({ payload }) => createChecklist(payload?.items || []));

resolver.define('postSummary', async ({ payload }) => {
  const issueKey = normaliseIssueKey(payload?.issueKey);
  if (!issueKey) throw new Error('A valid Jira issue key is required, for example KAN-1.');
  const result = await releaseRisk(payload.projectKey, payload.fixVersion, payload.ruleConfig);
  const text = riskSummaryText(result, result.fixVersion || result.projectKey);
  await postComment(issueKey, toAdf(text));
  return { postedTo: issueKey, verdict: result.verdict, score: result.score };
});

export const handler = resolver.getDefinitions();

// Rovo agent actions. Same engine, so the agent answer always matches the page.
function rovoProjectKey(payload) {
  const key = normaliseProjectKey(payload?.projectKey || payload?.context?.jira?.projectKey);
  if (!key) throw new Error('I need the Jira project key, for example KAN, to check this release.');
  return key;
}

export async function getReleaseRiskAction(payload = {}) {
  const result = await releaseRisk(rovoProjectKey(payload), payload.fixVersion, payload.ruleConfig);
  return {
    verdict: result.verdict, score: result.score, counts: result.counts,
    scope: result.scope, breakdown: result.breakdown,
    topRisks: result.risks.slice(0, 8).map((r) => ({
      issue: r.issueKey, severity: r.severity, evidence: r.evidence,
      nextAction: r.action, owner: r.owner, source: r.source, confidence: r.confidence,
    })),
    summary: riskSummaryText(result, result.fixVersion || result.projectKey),
  };
}

export async function createMitigationChecklistAction(payload = {}) {
  const result = await releaseRisk(rovoProjectKey(payload), payload.fixVersion, payload.ruleConfig);
  const outcome = await createChecklist(result.checklist.slice(0, 10));
  return { ...outcome, verdict: result.verdict, score: result.score, scope: result.scope };
}

export async function postRiskSummaryAction(payload = {}) {
  const issueKey = normaliseIssueKey(payload.issueKey);
  if (!issueKey) throw new Error('I need a valid Jira issue key, for example KAN-1, to post the summary.');
  const result = await releaseRisk(rovoProjectKey(payload), payload.fixVersion, payload.ruleConfig);
  const text = riskSummaryText(result, result.fixVersion || result.projectKey);
  await postComment(issueKey, toAdf(text));
  return { postedTo: issueKey, verdict: result.verdict, score: result.score, scope: result.scope };
}
