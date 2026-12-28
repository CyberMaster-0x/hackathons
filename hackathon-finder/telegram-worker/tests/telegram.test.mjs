import assert from "node:assert";
import { encodePrefs, decodePrefs, parsePrefsCommand, matchesPrefs, reminderDue,
  formatAlert, alertKeyboard } from "../src/logic.js";
import { handleUpdate, runAlerts } from "../src/index.js";

let passed = 0;
const check = async (name, fn) => { await fn(); passed++; console.log("pass", name); };
const now = new Date("2026-12-28T12:00:00Z");
const listing = (over = {}) => ({ id: "test-ai", name: "Test AI Hack", prize: 5000,
  prizeCurrency: "USD", prizeType: "cash", deadline: "2027-01-04T12:00:00Z",
  deadlineLabel: "4 Jan 2027", access: "online", solo: true, themes: ["ai agents"],
  source: "devpost", url: "https://test-ai.devpost.com/", risk: "Confirm eligibility.", ...over });

await check("prefs survive the Telegram deep link", () => {
  const p = { country: "Nigeria", keywords: ["ai", "voice"], cashOnly: true, minPrize: 500, withinDays: 30, soloOnly: true };
  const payload = encodePrefs(p);
  assert.ok(payload.length <= 64);
  const back = decodePrefs(payload);
  assert.equal(back.country, "Nigeria"); assert.deepEqual(back.keywords, ["ai", "voice"]);
  assert.equal(back.minPrize, 500); assert.equal(back.soloOnly, true);
  assert.equal(decodePrefs("not valid!!").cashOnly, true);
});
await check("prefs command parses", () => {
  const p = parsePrefsCommand("/prefs country=United_Kingdom keywords=web,ar cash=no min=1000 days=14 solo=yes");
  assert.equal(p.country, "United Kingdom"); assert.equal(p.cashOnly, false);
  assert.equal(p.minPrize, 1000); assert.equal(p.withinDays, 14);
});
await check("matching respects cash, prize, keyword, country, window", () => {
  const prefs = { country: "Nigeria", keywords: ["ai"], cashOnly: true, minPrize: 1000, withinDays: 30, soloOnly: true };
  assert.equal(matchesPrefs(listing(), prefs, now), true);
  assert.equal(matchesPrefs(listing({ prizeType: "credits" }), prefs, now), false);
  assert.equal(matchesPrefs(listing({ prize: 100 }), prefs, now), false);
  assert.equal(matchesPrefs(listing({ themes: ["fashion"], name: "Fashion Hack" }), prefs, now), false);
  assert.equal(matchesPrefs(listing({ excludedCountries: ["Nigeria"] }), prefs, now), false);
  assert.equal(matchesPrefs(listing({ deadline: "2027-03-01T12:00:00Z" }), prefs, now), false);
  assert.equal(matchesPrefs(listing(), { ...prefs, active: false }, now), false);
});
await check("deadline reminders at 7, 3 and 1 day", () => {
  assert.equal(reminderDue(listing(), {}, now), 7);
  assert.equal(reminderDue(listing({ deadline: "2026-12-31T12:00:00Z" }), {}, now), 3);
  assert.equal(reminderDue(listing({ deadline: "2026-12-29T12:00:00Z" }), {}, now), 1);
  assert.equal(reminderDue(listing({ deadline: "2027-01-02T12:00:00Z" }), {}, now), null);
});
await check("alert has approval gate, never registers", () => {
  const text = formatAlert(listing(), "match", now);
  assert.match(text, /\$5,000 USD/); assert.match(text, /Nothing is registered for you/);
  const kb = alertKeyboard(listing());
  assert.equal(kb.inline_keyboard[0][0].url, "https://test-ai.devpost.com/");
  assert.equal(kb.inline_keyboard[0][1].callback_data, "skip:test-ai");
});

// Mock KV and Telegram API. No real token, no network.
function mockEnv(listings) {
  const store = new Map(); const sent = [];
  const env = { TELEGRAM_BOT_TOKEN: "test-token-not-real", WEBHOOK_SECRET: "test-secret",
    SUBSCRIBERS: {
      get: async k => store.get(k) ?? null,
      put: async (k, v) => { store.set(k, v); },
      list: async ({ prefix }) => ({ keys: [...store.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })) }),
    } };
  const fetchFn = async (url, opts = {}) => {
    if (String(url).includes("live.json")) return { ok: true, json: async () => ({ listings }) };
    sent.push(JSON.parse(opts.body));
    return { ok: true, json: async () => ({ ok: true }) };
  };
  return { env, store, sent, fetchFn };
}

await check("subscribe, matches, skip and stop through the webhook handler", async () => {
  const { env, store, sent, fetchFn } = mockEnv([listing()]);
  await handleUpdate({ message: { chat: { id: 42 }, text: "/start " + encodePrefs({ country: "Nigeria", keywords: ["ai"] }) } }, env, fetchFn);
  assert.match(sent.at(-1).text, /alerts are on/);
  assert.equal(JSON.parse(store.get("sub:42")).prefs.country, "Nigeria");
  await handleUpdate({ message: { chat: { id: 42 }, text: "/matches" } }, env, fetchFn);
  assert.match(sent.at(-1).text, /Test AI Hack/);
  assert.ok(sent.at(-1).reply_markup.inline_keyboard);
  await handleUpdate({ callback_query: { id: "cb1", data: "skip:test-ai", message: { chat: { id: 42 } } } }, env, fetchFn);
  assert.deepEqual(JSON.parse(store.get("sub:42")).skipped, ["test-ai"]);
  await handleUpdate({ message: { chat: { id: 42 }, text: "/stop" } }, env, fetchFn);
  assert.equal(JSON.parse(store.get("sub:42")).prefs.active, false);
});
await check("cron sends match and reminder once, no repeats", async () => {
  const { env, sent, fetchFn } = mockEnv([listing()]);
  await handleUpdate({ message: { chat: { id: 7 }, text: "/subscribe" } }, env, fetchFn);
  sent.length = 0;
  const first = await runAlerts(env, fetchFn, now);
  assert.equal(first.sent, 2); // new match plus 7 day reminder
  const second = await runAlerts(env, fetchFn, now);
  assert.equal(second.sent, 0);
  assert.equal(sent.length, 2);
});
await check("webhook rejects calls without the secret", async () => {
  const worker = (await import("../src/index.js")).default;
  const { env } = mockEnv([]);
  const bad = await worker.fetch(new Request("https://x.workers.dev/webhook", { method: "POST", body: "{}" }), env);
  assert.equal(bad.status, 403);
  const health = await worker.fetch(new Request("https://x.workers.dev/health"), env);
  assert.equal(health.status, 200);
});

console.log(passed + " telegram tests passed, 0 failures");
