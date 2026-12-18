# ShipGuard ChatGPT weakness checklist

Started 18 December 2026. Tick each item only after code, tests, or live proof.

## Already true before this pass
- [x] ShipGuard is deployed to production and development and installed live in Jira at joolaniyi1.atlassian.net. Release Radar verified live at 88/100, verdict Ship it.
- [x] Judge installation link created with Sharing with anyone. Link is held for the Devpost submission and must not be regenerated.
- [x] Demo video v2 made, 2 minutes, under the 5 minute limit. Public YouTube upload still required before submission.

## ChatGPT weaknesses to tackle
- [x] Real release-version selection: project page must let the user pick a Jira fixVersion and scope the assessment to it, with an all-open-work option.
- [x] Configurable scoring rules: rules must not be only hardcoded while wording says teams control them. Let the user enable or disable rules and adjust points for a check, validated on the backend.
- [x] Stronger evidence detection: acceptance criteria and test evidence must use more than narrow text heuristics. Check summary, description, comments, labels, linked issues, subtasks, and status, and report evidence source and confidence.
- [x] More release evidence signals: add checks for missing rollback plan, missing release notes approval, unassigned open work, no fixVersion on release work, and blocked-by links, with clear evidence.
- [x] Integration coverage: add tests for Jira normalisation, JQL building and escaping, Rovo payload handling, mitigation validation, partial failure, duplicates, and comment summary generation.
- [x] Mitigation safeguards: validate issue keys and titles, cap batch size, confirm before creating from the project page, report created, existing, and failed separately, and never show failure as success.
- [x] JQL safety: escape and validate project key and fixVersion before building JQL.
- [x] Forge interface up to preview standard: score breakdown, evidence table feel, owner and next action, release selector, rule controls, honest limits, and clear loading and error states.
- [ ] Rovo end to end: actions must accept project key and fixVersion, return score breakdown and top risks, and only create or post when clearly asked. Live Rovo enablement on the site still needs browser proof.
- [x] Documentation consistency: README, INSTALL_JIRA, JUDGE_INSTALL, SUBMISSION_DRAFT, and design notes must say live installed, judge link created, demo ready, YouTube upload pending, and no false claims.
- [x] Submission placeholders removed where known: judge link exists, demo file exists, privacy page live. Public YouTube link remains the only placeholder until upload.
- [ ] Deploy fix to production and development, verify installations up to date, then live-check Release Radar, issue panel, mitigation subtasks, and Rovo in Jira.
- [x] Push updated code to GitHub and give Master the updated link.
- [ ] Only after live proof, revoke and delete the Atlassian API token as Master requested.

## Progress note, 18 December 2026

- Code, tests, and docs above are done. Tests pass 16 of 16.
- Pushed to GitHub commit b8994179645c23705b30b35d90b6ba3868c47138.
- Updated link: https://github.com/CyberMaster-0x/hackathons/tree/main/shipguard
- Deploy of this new version is blocked in the subagent because Forge is logged out and the Atlassian API token is not available in that context. Parent agent must deploy with the token supplied transiently, verify live, then revoke and delete the token.
- Rovo code is updated, but live Rovo enablement and invocation still need browser proof.
- Public YouTube upload remains required before Devpost submission.
