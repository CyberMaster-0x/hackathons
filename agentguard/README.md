# AgentGuard

**Your AI agents can act. You stay in control.**

AgentGuard is a human approval layer that sits between AI agents and the real
world. Agents now send email, spend money, delete files, share data and book
meetings on their own, and they make confident mistakes. AgentGuard makes
every proposed action wait in a queue, scores it for risk, checks it against
policies the human set, and lets the human approve it, edit it down, or block
it. Everything is written to an audit log.

Built for GenHacks. Built by Joseph Olaniyi only.

## Run it

Static site, no build step and no dependencies.

```bash
cd workspace/hackathons/genhacks-agentguard
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly in a browser also works.

## Test

```bash
node --check app.js && node --check logic.js
node --test tests/logic.test.js
```

## What it does

- **Live agent run.** Press play and an agent proposes actions one by one on
  an animated timeline, with narration, a progress bar, pause, step once and
  0.5x, 1x and 2x speeds. Every step is scored and checked as it arrives, and
  clicking a step opens it in the review panel. The rogue attack plays the
  same way: six escalating attempts, from a fake refund email to wiring
  $2,400 to a new account and exporting passwords. Two payments are blocked
  outright by policy, the rest are held for the human, and one button blocks
  every remaining attempt.
- **Approval queue.** Proposed agent actions wait as cards: send email, spend
  money, delete file, share data and book meeting. A simulator generates new
  proposals, and examples load whole scenarios.
- **Explainable risk score.** Every action gets a score from 0 to 100 with the
  exact factors listed, for example "Leaves your organisation +18" or "Known,
  trusted contact −12". No black box number.
- **Policy checks you can see.** Your rules are written in plain words as
  IF and THEN statements that update live. Every review shows a four step
  decision path, from agent proposed to risk scored to rules checked to
  verdict, and each rule that fires is highlighted as a rule hit with a plain
  reason. Spending over three times the limit is blocked outright and the
  approve button is disabled until the action is edited or the policy
  changes.
- **Approve, block or edit.** Editing the target, amount or description
  rechecks the risk score immediately, so a $240 payment can be edited down
  to $80 and approved safely. Approving a critical risk action asks for
  confirmation first, every decision can be undone, and the A, B, E and U
  keys approve, block, edit and undo.
- **Live policies.** Changing the spend limit slider or any policy toggle
  rechecks the whole queue instantly. An optional auto approve setting lets
  safe, reversible, low risk actions run without bothering the human.
- **Session charts.** Risk distribution, actions by type and verdict, and
  money protected over time are drawn as inline SVG from this session only.
  No chart library and no network calls, so the page works fully offline.
- **Audit log.** Every proposal, decision, edit, undo and policy change is
  recorded in order. Filter by event kind, search the log, and download it
  as JSON with policies and stats, or as CSV for a spreadsheet.
- **Session stats.** Pending, approved and blocked counts, time saved from
  approved actions with an estimated cost value, and money protected by
  blocked spend. Stats only count decisions actually made in the session.

## How it works

`logic.js` holds the pure, tested logic with no DOM code: `computeRisk`
scores an action from its type, reach, sensitivity, reversibility, recipient
count and amount against the spend limit; `evaluatePolicies` returns the
checks and a verdict of allowed, needs approval or blocked;
`shouldAutoApprove` gates the low risk shortcut; `computeStats` totals the
session; and `riskDistribution`, `typeVerdictCounts`,
`moneyProtectedSeries`, `decisionSummary` and `auditToCsv` feed the charts
and exports. `app.js` is the interface: live timeline, queue, inspector,
policies, simulator, examples, charts and audit log. `index.html` and
`styles.css` are a responsive dark console layout that stacks cleanly on
phones, with a skip link, keyboard shortcuts and focus states, live regions
for the timeline narration and audit log, and reduced motion support.

## Honest limits

This GenHacks build is a front end simulator with real risk and policy logic.
It does not connect to live email, banking, calendars or file systems, and no
real action is ever taken. All companies, people and amounts in the examples
are fictional. The next step is an API and tool wrapper so real agents must
request approval through AgentGuard before their tools run, plus accounts,
team roles and approval notifications.

## AI disclosure

AI assistance was used during development to help write and review code and
documentation for this project, under Joseph Olaniyi's direction. The product
idea, design decisions, testing and final submission are his. The app itself
contains no AI model: the risk scores and policy checks are deterministic
rules in `logic.js`, which is the point. A safety checkpoint should be
predictable and explainable.

## Licence

MIT. See `LICENSE`.
