# Telegram alerts setup

Hackathon Finder sends Telegram notifications for new matching hackathons and
deadline reminders at 7, 3 and 1 day before closing. Every alert carries an
approval gate. Approve opens the official page. Nothing is registered for the
user, no rules are agreed, and nothing is submitted by the bot.

## 1. Create the bot, about two minutes

1. Open Telegram and message **@BotFather**.
2. Send `/newbot`.
3. Name: `Hackathon Finder`
4. Username: must end in `bot`, for example `HackathonFinderBot`. If taken, try
   `HackathonFinderAlertsBot` or add your name.
5. BotFather replies with a token. Treat it like a password. Do not paste it
   in chat, in code, or in GitHub.

Put the final username in `telegram.js` at the site root, `BOT_USERNAME`, then
push the site again so the subscribe button points at the real bot.

## 2. Deploy the free worker

From this folder, with Node installed:

```bash
npx wrangler login
npx wrangler kv namespace create SUBSCRIBERS
```

Paste the returned KV id into `wrangler.toml`, replacing
`REPLACE_WITH_KV_NAMESPACE_ID`. The id is not a secret.

Set the two secrets. Wrangler asks for each value in the terminal, so neither
value enters chat or Git:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put WEBHOOK_SECRET
```

For `WEBHOOK_SECRET`, invent a long random string. It proves webhook calls
really come from Telegram.

```bash
npx wrangler deploy
```

Wrangler prints the worker address, like
`https://hackathon-finder-telegram.<your-subdomain>.workers.dev`.
Check `.../health` returns `{"ok":true,...}`.

## 3. Connect Telegram to the worker

Replace the three placeholders and run once. Keep the token out of shared
screenshots and shell history where you can.

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
  -d "url=https://hackathon-finder-telegram.<your-subdomain>.workers.dev/webhook" \
  -d "secret_token=<WEBHOOK_SECRET>"
```

Telegram should reply `{"ok":true,...}`.

## 4. Test it yourself

1. Open your bot in Telegram and send `/subscribe`.
2. Send `/prefs country=Nigeria keywords=ai,voice cash=yes min=500 days=30 solo=yes`
3. Send `/matches`. You should get matching cards with Approve, Skip and
   Remind me buttons.
4. Tap Skip on one. It should not come back.
5. Send `/stop`, then `/subscribe` again.

The daily cron runs at 08:00 UTC, 09:00 Lagos. It reads the live multi source
snapshot, `live.json`, sends each new match once, and sends deadline reminders
at 7, 3 and 1 day. Sent keys in KV stop repeat messages.

## Commands

- `/subscribe` turn alerts on, optionally with preferences from the website button
- `/matches` see up to five matches now
- `/prefs` view preferences, or change them in one line
- `/stop` turn alerts off

## Security notes

- The bot token lives only as a Cloudflare secret. It is never in this repo,
  never on the website, and visitors never see it.
- The webhook rejects any call without the secret header.
- Subscribers store only chat id, preferences, skipped and watching ids.
- Approve only opens the official page. Registration stays with the human.
