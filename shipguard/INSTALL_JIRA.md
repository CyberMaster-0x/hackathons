# ShipGuard live Jira status

ShipGuard is deployed and installed live. This file is the current status,
not the old pre-install plan.

- Jira site: https://joolaniyi1.atlassian.net
- Project checked live: KAN, My Software Team
- Release Radar verified live: 88/100, verdict Ship it
- App ID: 161acfea-8089-43f1-b55d-760b822ea130
- Judge installation link: created with Sharing with anyone. The link is
  held for the Devpost submission and must not be regenerated.
- Privacy policy: https://cybermaster-0x.github.io/hackathons/shipguard/privacy/
- Demo video: video/ShipGuard_Demo_v2.mp4, 2 minutes. Upload to YouTube as
  Public before submitting.

## Remaining live proof after each deploy

1. Open KAN and select ShipGuard. Confirm Release Radar loads with verdict,
   score, breakdown, and no error.
2. Choose a fixVersion if one exists, then return to all open work.
3. Open a flagged issue, add the ShipGuard panel if needed, and confirm the
   evidence, source, confidence, owner, and next action show.
4. Create mitigation subtasks once, confirm real subtask keys are shown, then
   click again and confirm existing subtasks are reused without duplicates.
5. Enable ShipGuard Release Captain in Rovo if the site allows it, ask what
   will block KAN, and confirm the answer cites real issue keys and owners.
6. Only after live proof, revoke and delete the Atlassian API token.

## Honest limits

ShipGuard reads Jira evidence available to the signed in user. It does not
invent CI, pull request, or deployment results. Rovo must be enabled on the
site before the agent can be invoked there.
