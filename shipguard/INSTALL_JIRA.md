# ShipGuard live Jira install steps

Master, ShipGuard is built and the preview buttons now work.
Your free Jira site already exists: https://joolaniyi1.atlassian.net
ShipGuard is not installed inside that Jira site yet. The one missing piece
is an Atlassian API token, because the Forge command line tool signs in with
an email plus API token, not with your account password. Nothing here is paid.

## What only you can do

1. Create an Atlassian API token at
   https://id.atlassian.com/manage-profile/security/api-tokens
   Give it to Muse only through the secure entry card, never in chat.
   Muse can also open that page in the browser and create the token with
   your saved login, if you approve.

## What Muse does next, with your approval

4. Install the Forge CLI and sign in with your email and the secure token:

   ```sh
   npm install -g @forge/cli
   forge login
   ```

5. Register the app once. This replaces the placeholder app id in
   `manifest.yml` with your real app id:

   ```sh
   cd shipguard
   forge register
   forge lint
   ```

6. Deploy and install it on your developer Jira site:

   ```sh
   forge deploy
   forge install --site joolaniyi1.atlassian.net --product jira
   ```

   The app asks for two permissions only: read Jira work, so it can score
   the release, and write Jira work, so it can create mitigation subtasks
   and post the summary comment when you click.

7. Seed a test project, for example Payments Platform with key PAY, and
   create the risky issues from the design: a critical unassigned payment
   bug due today, a blocked webhook issue, a Done story with no test
   notes, and an overdue refund task. Then open ShipGuard in the project
   sidebar and check the verdict, the issue panel, and the Rovo agent
   against the preview.

8. Create the judge installation link from the Forge sharing settings
   (Start sharing your app), so Codegeist judges can install ShipGuard
   on their own Jira site. Put that link, setup instructions, and the
   public demo video under five minutes into the Devpost submission.

## Submission time

Codegeist closes on Tuesday 22 December 2026. The Devpost page shows
3:00pm Eastern, which is 9:00pm Lagos time. Submit well before that,
ideally on Monday 21 December, after the live install and demo video
are checked.

## Honest limits

Until step 6 is done, ShipGuard has only been tested with sample data
and unit tests. The Rovo agent, subtask creation, and comment posting
must be verified on the real Jira site before we claim they work live.
