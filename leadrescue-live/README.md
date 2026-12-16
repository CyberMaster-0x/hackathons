# LeadRescue Live

Free WhatsApp lead inbox for small businesses. A seller signs up, gets a
seller code and a customer link, shares the link anywhere they sell, and
every customer who messages through it lands in a ranked inbox, hottest
buyer first. The seller edits a ready reply and sends it back on WhatsApp
from inside the app.

This is the real product build, not the hackathon demo. Zero npm
dependencies. Node 22.5 or newer, built in SQLite, one Dockerfile.

## How routing works

Customers message one shared LeadRescue WhatsApp number. The seller link is
`https://wa.me/<shared number>?text=LR-XXXXXX%20Hello...`, so the first
message carries the seller code and routes to the right seller. Later
messages from the same phone route automatically by the stored customer
route. No copying, no exporting chats.

## Run locally

```bash
npm test
LEADRESCUE_WHATSAPP_NUMBER=14155238886 npm start
# open http://localhost:3000
```

Without provider keys, signup, ranking and manual lead add work, and reply
sending returns a clear "not connected yet" message instead of pretending.

## Deploy on Railway

1. Push this folder to GitHub, or deploy the folder with the Railway CLI.
2. Create a Railway service from the repo. The Dockerfile and railway.json
   are picked up automatically.
3. Add a Railway Volume mounted at `/data` so the SQLite database survives
   redeploys. `DATABASE_PATH` already points at `/data/leadrescue.db`.
4. Generate a public domain in service Settings, Networking.
5. Set the variables from `.env.example` in Railway Variables. Secrets live
   there only, never in code, chat or git.
6. Set `PUBLIC_BASE_URL` to the generated domain, for example
   `https://leadrescue-production.up.railway.app`.

## Connect Twilio WhatsApp, sandbox first

Joseph already has a Twilio trial account. In Twilio Console:

1. Messaging, Try it out, Send a WhatsApp message. Note the sandbox number,
   `+1 415 523 8886`, and your join code, shown as `join <two words>`.
2. In the sandbox settings, set "When a message comes in" to
   `https://<your domain>/webhooks/twilio` with method POST.
3. Railway Variables: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
   `TWILIO_WHATSAPP_FROM=whatsapp:+14155238886`,
   `LEADRESCUE_WHATSAPP_NUMBER=14155238886`,
   `TWILIO_SANDBOX_JOIN_CODE=<the two words after join>`.
4. Test end to end. Sign up on LeadRescue, copy your customer link. On a
   phone, first send `join <code>` to the sandbox number once, then open
   your customer link and send the message. The lead appears in your inbox.
   Reply from LeadRescue and confirm the phone receives it.

Sandbox limits to be honest about in public posts: each customer must send
the join code once, sandbox sessions expire after 72 hours of no message,
and Twilio trial accounts add a trial notice to outbound messages. It is
right for first users and proof. It is not the final public number.

## Go fully public

Apply for a production WhatsApp sender, either through Twilio, a WhatsApp
sender registration with your business details, or Meta WhatsApp Cloud API
directly. When approved:

- Twilio route: set `TWILIO_WHATSAPP_FROM` and
  `LEADRESCUE_WHATSAPP_NUMBER` to the approved number, delete
  `TWILIO_SANDBOX_JOIN_CODE`. The join step and sandbox notice disappear
  from the site automatically.
- Meta route: create a Meta app with WhatsApp, set the webhook to
  `https://<your domain>/webhooks/meta` with your `META_VERIFY_TOKEN`,
  subscribe to messages, then set `META_APP_SECRET`, `META_ACCESS_TOKEN`,
  `META_PHONE_NUMBER_ID` and `LEADRESCUE_WHATSAPP_NUMBER`. The Meta adapter
  feeds the same ingest and reply path.

Seller codes, accounts and leads carry over. Customer links update to the
new number automatically because they are built from the server setting.

## What is built

- Seller signup and login, scrypt password hashing, hashed session tokens,
  HttpOnly cookies, CSRF protection on mutations, auth rate limits.
- Unique seller code and customer link per seller.
- Twilio webhook with signature verification, Meta webhook with verify
  handshake and signature verification, one shared ingest path.
- Lead ranking reused from the hackathon engine, with visible score reasons,
  budget, location, product and urgency extraction for Nigerian sellers.
- Dashboard with stats, reply next, ranked leads, conversation thread,
  editable reply and follow up drafts, send on WhatsApp, mark done.
- Manual lead add for enquiries from other channels.
- Health endpoint, Dockerfile, Railway config, 10 integration tests.

## Honest limits and next steps

- Ranking is transparent rules, not a cloud model. That keeps it free,
  fast and explainable. A model can join later behind the same interface.
- SQLite on one volume is right for early users. The schema is plain
  relational SQL, so Postgres is a driver swap when volume demands it.
- No password reset email yet, no email verification, no admin panel.
  Add before heavy promotion.
- Free plan has no limits coded yet. Premium later can gate volume,
  follow up automation, team seats and a seller's own WhatsApp number.
- WhatsApp policy: customers must message first, which this flow does.
  Do not use LeadRescue for cold bulk messaging.
