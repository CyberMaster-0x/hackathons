# ShipGuard judge installation link: how we get it

Master, ShipGuard is deployed to production and installed in your live Jira.
The judge installation link has already been created with Sharing with
anyone. It is held for the Devpost submission. Do not regenerate it, because
a new link stops the old one working for new installs.

## How it was created, for the record

1. Open the ShipGuard app in the Developer Console:
   https://developer.atlassian.com/console/myapps/161acfea-8089-43f1-b55d-760b822ea130/manage/distribution
2. In the left menu, select **Distribution**.
3. Under **Distribution controls**, select **Edit**.
4. Choose **Sharing**. Do not choose "Sharing within organization",
   because judges outside your organization cannot install with that
   setting, even with the link.
5. Fill in the app details it asks for (name ShipGuard, a short
   description, and support contact joolaniyi1@gmail.com) and select
   **Save changes**.
6. Select **Jira** as the Atlassian app ShipGuard installs onto.
7. Copy the **installation link** shown and paste it into the Devpost
   submission, in the access or installation link field. Keep the same
   link in `SUBMISSION_DRAFT.md`.

That link is the judge installation link. A judge who is an admin of
their Jira site opens it, chooses their site, approves the two
permissions (read Jira work and write Jira work), and ShipGuard appears
in their project navigation.

## Before submitting, test the link like a judge

- Open the link in a private window or a different Atlassian account that
  is not an app contributor, and confirm the install screen appears.
- Do not regenerate the link after pasting it into Devpost. Generating a
  new link stops the old one working for new installs.
- ShipGuard has no licence in its manifest and has not been submitted to
  the Marketplace, so link sharing is allowed. If it is ever submitted to
  the Marketplace, a separate unlicensed copy would be needed for sharing.

## Instructions to give judges with the link

1. Open the installation link and install ShipGuard on your Jira Cloud
   site. You must be a site admin. Approve read and write Jira work.
2. Open any Jira software project and select **ShipGuard** in the project
   navigation. Choose a fixVersion or assess all open work. The Release Risk
   Radar shows the verdict, score out of 100, score breakdown, and risks
   sorted by impact with evidence source, confidence, owner, and next action.
3. To see a dramatic verdict, seed a few risky issues first: a highest
   priority bug with no assignee, a blocked issue, an overdue task, and a
   Done issue with no test notes. Refresh ShipGuard and watch the score
   fall, with evidence and an owner named for every risk.
4. Open a flagged issue to see the ShipGuard issue panel explaining why
   it was flagged.
5. Select **Create mitigation checklist as subtasks**, then confirm. Real
   Jira subtasks are created once. Clicking again reuses existing identical
   subtasks instead of duplicating them.
6. In Rovo, ask the **ShipGuard Release Captain**: "What will block this
   release?" Give it your project key. It answers from the same evidence
   and can create the checklist or post a summary comment when asked.

## Source

Atlassian, "Distribute your apps" and "Start sharing your app":
https://developer.atlassian.com/platform/forge/distribute-your-apps/

Codegeist 2026 requires an installation link for judges and a public
YouTube demo video under five minutes:
https://codegeist2026.devpost.com/
