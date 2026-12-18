# ShipGuard improvement checklist

Started 18 December 2026. Tick each item only after code, tests, or live proof.

## Already true before this pass
- [x] ShipGuard is deployed to production and development and installed live in Jira at joolaniyi1.atlassian.net. Release Radar verified live at 88/100, verdict Ship it.
- [x] Judge installation link created with Sharing with anyone. Link is held for the Devpost submission and must not be regenerated.
- [x] Demo video v2 made, 2 minutes, under the 5 minute limit. Public YouTube upload still required before submission.

## Improvements to tackle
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
- New version 2.3.0 deployed to production and development on 18 December 2026; both installations on joolaniyi1.atlassian.net show Up-to-date. Forge lint: no issues. Tests: 16 of 16.
- Live-data check through the new scoring engine on project KAN: verdict Ship with caution, 58/100, 8 open issues, 0 critical, 0 blocked, 5 unassigned. Stricter new rules explain the drop from the earlier 88/100.
- Mitigation subtask creation proven against live Jira using the discovered Subtask type: KAN-9 created under KAN-6.
- Rovo code is updated and its risk logic is proven on live KAN data, but live Rovo agent enablement and invocation in the Jira UI still need browser proof.
- Public YouTube upload remains required before Devpost submission.

- Rovo reachability and validation pass, 18 December 2026: added Ask
  ShipGuard in Rovo buttons (Forge bridge rovo.open with isEnabled check
  and an honest not-enabled message) to the project page and issue panel;
  Rovo actions now parse LLM payloads tolerantly (aliases, issue keys,
  context URLs, omitted project key) via src/lib/rovo.js; fixVersion
  "null"/"none" no longer scopes to a non-existent version; project-key
  validation is consistent. Manifest projectKey is optional. Tests 19/19.
  Deploy and live Rovo proof still required; on a site without Rovo
  activated the agent cannot appear, which the button now states plainly.
- Rovo fix deployed 18 December 2026 as version 2.4.0 to production and development; both installations on joolaniyi1.atlassian.net Up-to-date. Forge lint no issues, tests 19/19. Live Rovo agent UI proof still requires browser check; if Rovo is not activated on the site the Ask ShipGuard button states that plainly.

- Dashboard excellence pass, 18 December 2026: project page rebuilt as a
  native UI Kit dashboard (verdict hero with score donut, KPI cards, six
  release gates, next best actions with projected score, points chart,
  evidence table, owner accountability, rules tab). Live-test validation
  bugs fixed: invalid rule points are marked in the UI and never silently
  change the score, backend adjustments are reported as warnings, and
  capped 0-point findings are separated from score blockers and excluded
  from the checklist. Post risk summary is now a confirmed UI action on
  both surfaces. Issue panel shows its point deduction. Preview updated to
  match, with correct rule numbers. Tests 21/21. Deploy and live browser
  proof of this dashboard version still required before submission, then
  public YouTube upload, Devpost submission, and token revocation.
