# ShipGuard — Codegeist 2026 submission draft

Category: Apps for Software Teams. Bonus: Best Agents (Rovo).

Tagline: Know what will block your release, who owns it, and what happens
next, before Friday finds out for you.

## What it does

ShipGuard is a Forge app inside Jira. The project page scores a release out
of 100 and gives one verdict: ship it, ship with caution, or do not ship
yet. Under the verdict is the evidence, the exact issues most likely to
block the release, sorted by impact, each with its owner and a concrete
next action. One click creates a mitigation checklist as real subtasks on
the risky issues. The issue panel explains why a single issue is flagged.
The Rovo agent, ShipGuard Release Captain, answers "What will block this
release?" from the same engine, citing issue keys and owners, and can
create the checklist or post a risk summary comment when asked.

## How it works

Forge functions read live Jira issues with the user's permissions through
the Jira REST API, normalise them, and run a pure rule engine: critical
bugs, unassigned work, blocked issues, overdue and stale work, missing
acceptance criteria, and done work with no test notes. Per-rule caps keep
the score honest. UI Kit renders the project page and issue panel. No paid
AI key is needed for the verdict, and the agent cannot invent a different
answer because it shares the engine.

## Links to fill before submitting

- Installation link for judges: create after `forge deploy` and sharing.
- Demo video (public YouTube, under 5 minutes): record the preview, then
  the installed app on a seeded Jira project, then the Rovo agent.
- Source: https://github.com/CyberMaster-0x/hackathons/tree/main/shipguard
- Preview: https://cybermaster-0x.github.io/hackathons/shipguard/preview/

## Honest limits

Acceptance criteria and test notes are detected from issue text. The rules
are a starting set. ShipGuard advises; humans decide whether to ship.
