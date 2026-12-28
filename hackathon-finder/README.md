# Hackathon Finder Agent

An agentic website for the Open Agentic Web Challenge. A person, or another agent, asks for cash hackathons they can enter from their country. Three agents search, check eligibility and plan the entry. Joining always waits for human approval.

Live site: https://cybermaster-0x.github.io/hackathons/hackathon-finder/

Manifest: https://cybermaster-0x.github.io/hackathons/hackathon-finder/agent-manifest.json

Built by Joseph Olaniyi. Design first in Figma, clean product UI. AI assisted build, disclosed.

## Honest scope

Live listings are merged and deduplicated from six sources. Devpost, DoraHacks and Unstop public APIs are fetched in the visitor browser. MLH, ETHGlobal and HackerEarth have no browser friendly API, so an hourly GitHub Actions job refreshes a same origin snapshot, `live.json`, which also covers browsers that block the direct fetches. If every live route fails, clearly labelled sample data checked 28 December 2026 is shown and never presented as live. The tool result states the source mode, fetched time and per source status.

Listing data often does not carry country eligibility, team size or student gates. Country defaults to Any country. The visitor selects their country; unknown eligibility for that country is flagged, never claimed as eligible. Known exclusions for the selected country and in person events in another country are dropped by the country filter. Headline prizes can mix cash with credits, tokens or other rewards, and prizes stay in their listed currency. Every listing must be verified on its official page before joining. The join action records approval in a demo store, shows a success message, and opens the official page so the visitor registers there. It never registers anyone, agrees to rules, or submits.

## The three agents

1. Finder, the front agent. Takes the request, delegates, returns the shortlist soonest first.
2. Eligibility. Flags credit prizes, student gates, required technology and late entry risks.
3. Planner. Ranks by deadline, cash and fit, writes the build plan, requests approval before any join.

## Grounded actions

- `website_search_hackathons` searches the live multi source set by theme, cash only, visitor country, solo and days left.
- `website_filter_eligibility` returns flags and a plain verdict per listing.
- `website_plan_entry` builds a dated entry plan for one listing.
- `website_request_join_approval` is marked irreversible, so the browser asks first. Demo store only.

## Telegram alerts

Visitors set country, keywords, cash only, minimum prize, closing window and
solo friendly on the site, then subscribe in Telegram. Preferences travel in
the bot deep link. A free Cloudflare Worker in `telegram-worker/` stores
subscribers in KV, sends new matching hackathons once, and sends deadline
reminders 7, 3 and 1 day before closing on a daily cron. Every alert carries
the same approval gate as the site. Approve opens the official page, Skip
hides the listing, Remind me watches it. Nothing is registered for the user.
The bot token lives only as a Cloudflare secret, never in this repo or on the
site, and the webhook rejects calls without its secret header. Setup steps are
in `telegram-worker/SETUP.md`. Tests: `node telegram-worker/tests/telegram.test.mjs`.

## Open Agentic Web fit

Public `agent-manifest.json` at the site base, one network named `hackathon_finder`, front agent `finder`, resolved network file with no substitutions, browser runtime with bring your own key, closed peer policy, no API keys in published files, consent before the irreversible action. The runtime and bridge come from the official agentic web example under Apache 2.0. See `RUNTIME_LICENSE.txt` and `runtime/LICENSE.txt`.

## Run locally

Serve the folder over HTTP so the manifest and network load with CORS, for example `npx serve .` then open the printed address. The filters work without a model key. The assistant needs the visitor key in AI model settings.

## Tests

`node tests/logic.test.mjs` covers cash filtering, ordering, eligibility flags, Devpost, DoraHacks and Unstop normalization, cross source dedupe, live, snapshot and sample fallback labelling, the approval gate, manifest shape, network references and a secret scan of published files.

## Demo script, under three minutes

1. Ask for cash hackathons from your country closing soon that fit AI agents, naming your country.
2. Show a non cash or invite only listing flagged, and a known country exclusion dropped after selecting that country.
3. Show live listings from more than one source ranked with deadline, days left, source and risk.
4. Open its build plan.
5. Click request join approval, show the human gate, then the success message opening the official page.
6. Show `agent-manifest.json` so other agents can call `hackathon_finder` as a peer.
