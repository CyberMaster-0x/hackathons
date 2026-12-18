# ShipGuard Release Risk Radar for Jira

Can we ship on Friday? ShipGuard answers inside Jira with a score out of
100, a clear verdict, and the exact issues most likely to block the release,
each with evidence, an owner, and a next action. One click turns the risks
into a mitigation checklist of Jira subtasks.

Built on Atlassian Forge for Codegeist 2026, category Apps for Software
Teams, with a Rovo agent for the Best Agents bonus prize.

## Why it is different

Most release dashboards show counts. ShipGuard shows accountability. Every
deduction names the issue, the owner, and the fix, and the mitigation
checklist is created as real subtasks on the risky issues, so the warning
becomes tracked work instead of a paragraph nobody opens again. The score
comes from clear rules the user can turn off or reweight for a check, not a
black box, and no paid AI key is needed for the verdict.

## Surfaces

- **Jira project page** (`jira:projectPage`): fixVersion release selector,
  verdict, score, score breakdown, evidence sorted by impact with source and
  confidence, configurable scoring rules, and a confirmed checklist button.
- **Jira issue panel** (`jira:issuePanel`): why this issue is flagged and
  its mitigation subtasks.
- **Rovo agent** (`rovo:agent`): ShipGuard Release Captain. Ask "What will
  block this release?" It calls the same engine, so its answer always
  matches the page, and it only creates subtasks or posts a summary when
  asked.

## Scoring rules

Starting at 100: critical bug with no owner −18, open incident −12,
critical bug −10, blocked −8, overdue −7, missing rollback plan −6, release
notes not approved −5, stale work −5, missing test evidence −4, no
acceptance criteria −4, issue outside the selected fixVersion −4, unassigned
open work −3, and done with no test notes −3. Rules can be disabled or
reweighted for a check, with backend validation. Per-rule caps stop one noisy
rule burying the verdict. 80 and above ships, 55 to 79 ships with caution,
below 55 does not ship yet.

## Preview without Jira

Open `preview/index.html`, or the hosted preview, to try the verdict,
scenarios, and checklist with sample data.

## Install on a Jira Cloud site

You need a free Atlassian Cloud developer site and the Forge CLI.

```bash
npm install -g @forge/cli
forge login
cd shipguard
npm install
forge register   # writes your real app id into manifest.yml
forge deploy
forge install    # choose your Jira Cloud site
```

Then open a Jira project and select ShipGuard in project navigation. Choose
a fixVersion or assess all open work. Seed a few risky issues first, for
example a highest priority bug with no assignee, a blocked issue, and a done
issue with no test notes, so the radar has evidence to show.

Live status, 18 December 2026: ShipGuard is deployed to production and
development and installed live at https://joolaniyi1.atlassian.net. The
Release Radar was verified inside real Jira at 88/100, verdict Ship it. The
judge installation link has been created with Sharing with anyone and is held
for the Devpost submission. Do not regenerate it.

Honest limits: ShipGuard reads Jira evidence available to the signed in user,
including summary, description, comments, labels, linked issues, subtasks, and
fixVersions. It does not invent CI, pull request, or deployment results.
Missing evidence is reported as missing, never as a pass. It advises; humans
decide.

## Tests

```bash
npm test
```

The scoring engine is pure and unit tested, including fixVersion scope,
configurable rules, evidence sources, JQL escaping, mitigation validation,
per-rule caps, and raw Jira issue normalisation.

## Licence

MIT. Built by Joseph Olaniyi. Connect on LinkedIn:
https://www.linkedin.com/in/-josepholaniyi/
