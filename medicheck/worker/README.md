# MediCheck AI Worker

Cloudflare Worker that holds the Gemini API key server side and returns
structured JSON extraction for a suspected medicine report. The frontend
never sees the key. The deterministic MediCheck rules engine scores report
patterns separately, and a human reviewer makes every decision.

## Deploy, owner only

```bash
cd worker
wrangler deploy
wrangler secret put GEMINI_API_KEY
```

Paste the key only into the Wrangler secret prompt. Never put it in
`wrangler.toml`, frontend code, GitHub, chat, or screenshots.

After deployment, set the frontend endpoint to the Worker URL plus
`/analyse`, for example by opening MediCheck with
`?aiEndpoint=https://medicheck-ai.<account>.workers.dev/analyse`
for testing, then hard code that public endpoint URL, never the key,
in `AI_ENDPOINT` in `app.js` for the public demo.

## Contract

`POST /analyse` with JSON `{ "reportText": "..." }` returns
`{ "source": "gemini", "model": "...", "extraction": { ... },
"humanReviewRequired": true }`.

Extraction fields: medicine, batch, seller, location, category,
warningIndicators, summary, confidence.

If the secret is missing or the model response fails validation, the
Worker returns an error and the frontend falls back to local rules,
clearly labelled AI unavailable. It never fakes an AI result.
