# AgentGuard — GenHacks submission draft

**Tagline:** Your AI agents can act. You stay in control.

**What it does:** AgentGuard is a human approval layer between AI agents and
the real world. A live timeline shows an agent proposing actions step by
step. Every action (send email, spend money, delete a file, share data, book
a meeting) waits in a queue, gets an explainable risk score, and is checked
against policies the human set, with a visible decision path showing which
rules fired. The human approves, edits or blocks it, with confirmation on
critical actions and undo on every decision. Session charts and a
filterable audit log with JSON and CSV export record exactly what happened.

**How I built it:** Static HTML, CSS and JavaScript with no build step and
no dependencies, so it works fully offline. `logic.js` holds the pure risk
scoring, policy checks, stats, chart data and CSV logic with 13 Node tests.
`app.js` runs the live timeline, queue, inspector, policy visuals, inline
SVG charts and audit log. It is fully responsive, keyboard friendly and
works on phones.

**Try this in the demo:** Press play on the live agent run, edit the $240
sponsored post down to $80 and approve it, then play the rogue attack. Six
escalating attempts, two payments blocked outright by policy, $3,250 of
spend protected when you block the rest. Finish on the charts and download
the audit log as CSV.

**Honest scope:** This is a front end simulator with real risk and policy
logic. It does not touch live email, banking or files yet. Next step is an
API so real agents must request approval before their tools run.

**Built by:** Joseph Olaniyi only. AI assistance was used during development
to help write and review code and documentation under his direction. See the
AI disclosure in the README.
