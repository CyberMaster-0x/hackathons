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
comes from clear rules the team controls, not a black box, and no paid AI
key is needed for the verdict.

## Surfaces

- **Jira project page** (`jira:projectPage`): verdict, score, radar counts,
  risk table sorted by impact, scoring rules, and the checklist button.
- **Jira issue panel** (`jira:issuePanel`): why this issue is flagged and
  its mitigation subtasks.
- **Rovo agent** (`rovo:agent`): ShipGuard Release Captain. Ask "What will
  block this release?" It calls the same engine, so its answer always
  matches the page, and it only creates subtasks or posts a summary when
  asked.

## Scoring rules

Starting at 100: critical bug with no owner −18, open incident −12,
critical bug −10, blocked −8, overdue −7, no update for over 5 days −5, no
acceptance criteria −4, done with no test notes −3. Per-rule caps stop one
noisy rule burying the verdict. 80 and above ships, 55 to 79 ships with
caution, below 55 does not ship yet.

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

Then open a Jira project, go to Apps, and open ShipGuard. Seed a few risky
issues first, for example a highest priority bug with no assignee, a blocked
issue, and a done issue with no test notes, so the radar has evidence to
show. For judges, use `forge install` sharing to create the installation
link, and include the setup steps above in the submission.

Honest limits: ShipGuard reads the issues it can see with your permissions,
acceptance criteria and test notes are detected from issue text, and the
rules are a starting set a team should tune. It advises; humans decide.

## Tests

```bash
npm test
```

The scoring engine is pure and unit tested, including the sample Friday
release, the per-rule caps, and raw Jira issue normalisation.

## Licence

MIT. Built by Joseph Olaniyi. Connect on LinkedIn:
https://www.linkedin.com/in/-josepholaniyi/
