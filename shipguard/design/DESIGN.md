# ShipGuard design and built status

Quality line: a release control tower inside Jira. One verdict, the evidence behind it, and one click to act.

Look: deep ink navy panels on cool grey, white cards, signal red for critical and the main action, amber for warnings, green only for checks passed. No cream, terracotta, serif, lime, or warm coral, so it does not look like PhysicsLab, SolarSizer, or HearMe. Type is a plain bold sans with mono issue keys, like a Jira native tool. Text is dark and bold throughout.

Screens:
1. Jira project page. Release verdict, score ring at 38 out of 100, radar counts, and a risk table sorted by impact with evidence and owner for each issue.
2. Jira issue panel. The flagged payment bug, why ShipGuard flagged it, the mitigation checklist as subtasks, and the risk summary comment ready to post.
3. Rovo agent. Ask what will block Friday, get an answer linked to real issues, with configurable scoring rules shown beside it.
4. Mobile release view. Verdict, score, top risks, and the checklist action.

Built status, 18 December 2026: Jira project page, issue panel, and Rovo
agent actions are built on Forge. ShipGuard is deployed to production and
development and installed live at https://joolaniyi1.atlassian.net. The
Release Radar was verified live at 88/100, verdict Ship it. The judge
installation link has been created. Demo video v2 is ready for public
YouTube upload. Scoring uses clear configurable rules, so no paid AI key is
needed for the core verdict.
