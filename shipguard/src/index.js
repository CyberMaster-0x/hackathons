import ResolverModule from '@forge/resolver';
import { assessRelease, assessIssue, riskSummaryText, toAdf, RULES } from './lib/scoring.js';
import { fetchReleaseIssues, fetchIssue, createSubtask, postComment } from './lib/jira.js';
import { normaliseProjectKey } from './lib/subtask.js';

// @forge/resolver is CommonJS. Under ESM ("type": "module") the default
// import is the whole namespace object ({ default: Resolver, makeResolver }),
// so `new Resolver()` throws "out_namespaceObject is not a constructor"
// in the deployed bundle. Unwrap the real class either way.
const Resolver = ResolverModule.default ?? ResolverModule;

const resolver = new Resolver();

async function releaseRisk(projectKey, fixVersion) {
  const issues = await fetchReleaseIssues(projectKey, fixVersion);
  const result = assessRelease(issues);
  return { ...result, rules: RULES, projectKey, fixVersion: fixVersion || null };
}

resolver.define('getReleaseRisk', async ({ context, payload }) => {
  const projectKey = payload?.projectKey || context?.extension?.project?.key;
  if (!projectKey) throw new Error('No project in context. Open ShipGuard from a Jira project page.');
  return releaseRisk(projectKey, payload?.fixVersion);
});

resolver.define('getIssueRisk', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key;
  if (!issueKey) throw new Error('No issue in context.');
  const issue = await fetchIssue(issueKey);
  const risks = assessIssue(issue);
  return { issue, risks, checklist: risks.map((r) => r.action) };
});

resolver.define('createChecklist', async ({ payload }) => {
  const created = [];
  const failed = [];
  for (const item of payload?.items || []) {
    try {
      created.push({ parent: item.issueKey, key: await createSubtask(item.issueKey, item.title) });
    } catch (e) {
      failed.push({ parent: item.issueKey, error: String(e.message || e) });
    }
  }
  return { created, failed };
});

resolver.define('postSummary', async ({ payload }) => {
  const result = await releaseRisk(payload.projectKey, payload.fixVersion);
  const text = riskSummaryText(result, payload.fixVersion || payload.projectKey);
  await postComment(payload.issueKey, toAdf(text));
  return { postedTo: payload.issueKey, verdict: result.verdict, score: result.score };
});

export const handler = resolver.getDefinitions();

// Rovo agent actions. Same engine, so the agent answer always matches the page.
// The LLM can pass the project key in any case, or omit it: normalise and
// fail with a clear, speakable error instead of a broken JQL query.
function rovoProjectKey(payload) {
  const key = normaliseProjectKey(
    payload?.projectKey || payload?.context?.jira?.projectKey,
  );
  if (!key) {
    throw new Error('I need the Jira project key, for example KAN, to check this release.');
  }
  return key;
}

export async function getReleaseRiskAction(payload) {
  const result = await releaseRisk(rovoProjectKey(payload), payload.fixVersion);
  return {
    verdict: result.verdict, score: result.score, counts: result.counts,
    topRisks: result.risks.slice(0, 8).map((r) => ({
      issue: r.issueKey, severity: r.severity, evidence: r.evidence, nextAction: r.action, owner: r.owner,
    })),
    summary: riskSummaryText(result, payload.fixVersion || payload.projectKey),
  };
}

export async function createMitigationChecklistAction(payload) {
  const result = await releaseRisk(rovoProjectKey(payload), payload.fixVersion);
  const created = [];
  const failed = [];
  for (const item of result.checklist.slice(0, 10)) {
    try {
      created.push({ parent: item.issueKey, key: await createSubtask(item.issueKey, item.title) });
    } catch (e) {
      failed.push({ parent: item.issueKey, error: String(e.message || e) });
    }
  }
  return { created, failed, verdict: result.verdict, score: result.score };
}

export async function postRiskSummaryAction(payload) {
  const result = await releaseRisk(rovoProjectKey(payload), payload.fixVersion);
  const text = riskSummaryText(result, payload.fixVersion || payload.projectKey);
  await postComment(payload.issueKey, toAdf(text));
  return { postedTo: payload.issueKey, verdict: result.verdict, score: result.score };
}
