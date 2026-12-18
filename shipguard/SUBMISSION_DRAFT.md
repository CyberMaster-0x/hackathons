# ShipGuard — Codegeist 2026 submission draft

Category: Apps for Software Teams. Bonus: Best Agents (Rovo).

Tagline: Know what will block your release, who owns it, and what happens
next, before Friday finds out for you.

## What it does

ShipGuard is a Forge app inside Jira. The project page lets the user choose
a fixVersion or assess all open work, scores the release out of 100, and
gives one verdict: ship it, ship with caution, or do not ship yet. Under the
verdict is a score breakdown and the evidence, the exact issues most likely
to block the release, sorted by impact, each with evidence source,
confidence, owner, and a concrete next action. A confirmed click creates a
mitigation checklist as real subtasks on the risky issues, reusing existing
identical subtasks instead of duplicating them. The issue panel explains why
a single issue is flagged.
The Rovo agent, ShipGuard Release Captain, answers "What will block this
release?" from the same engine, citing issue keys and owners, and can
create the checklist or post a risk summary comment when asked.

## How it works

Forge functions read live Jira issues with the user's permissions through
the Jira REST API, normalise summary, description, comments, labels, linked
issues, subtasks, and fixVersions, and run a pure rule engine: critical bugs,
incidents, blocked, overdue and stale work, missing rollback plan, release
notes not approved, missing test evidence, missing acceptance criteria,
unassigned work, and done work with no test notes. Rules can be disabled or
reweighted for a check, with backend validation. JQL is built with validated
project keys and escaped fixVersion names. Per-rule caps keep the score
honest. UI Kit renders the project page and issue panel. No paid AI key is
needed for the verdict, and the agent cannot invent a different answer
because it shares the engine.

## Links

- Installation link for judges: created with Sharing with anyone and held for Devpost. Do not regenerate it. App deployed to production and installed live at https://joolaniyi1.atlassian.net, Release Radar verified at 88/100, Ship it.
- Demo video: video/ShipGuard_Demo_v2.mp4 ready, 2 minutes, 1920x1080, voiceover. Remaining step: upload to YouTube as Public and paste the public link into Devpost before submitting.
- Source: https://github.com/CyberMaster-0x/hackathons/tree/main/shipguard
- Preview: https://cybermaster-0x.github.io/hackathons/shipguard/preview/
- Privacy policy: https://cybermaster-0x.github.io/hackathons/shipguard/privacy/ (paste this in the Developer Console distribution form where it asks for a privacy policy URL)

## Honest limits

ShipGuard reads Jira evidence available to the signed in user. It does not
invent CI, pull request, or deployment results. Missing evidence is reported
as missing, never as a pass. ShipGuard advises; humans decide whether to ship.
