// Hackathon Finder Telegram alerts. Free Cloudflare Worker.
// Secrets, set with wrangler secret put, never committed:
//   TELEGRAM_BOT_TOKEN   from @BotFather
//   WEBHOOK_SECRET       any long random string you invent
// KV binding SUBSCRIBERS stores chat preferences and sent alert keys.
import { DEFAULT_PREFS, decodePrefs, parsePrefsCommand, sanitizePrefs,
  matchesPrefs, reminderDue, formatAlert, alertKeyboard, prefsSummary } from "./logic.js";

const LIVE_JSON = "https://cybermaster-0x.github.io/hackathons/hackathon-finder/live.json";
const SITE = "https://cybermaster-0x.github.io/hackathons/hackathon-finder/";

async function tg(env, method, body, fetchFn = fetch) {
  const r = await fetchFn("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/" + method, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  return r.json().catch(() => ({ ok: false }));
}
const send = (env, chatId, text, extra = {}, fetchFn) =>
  tg(env, "sendMessage", { chat_id: chatId, text, disable_web_page_preview: true, ...extra }, fetchFn);

async function getSub(env, chatId) {
  const raw = await env.SUBSCRIBERS.get("sub:" + chatId);
  return raw ? JSON.parse(raw) : null;
}
async function putSub(env, chatId, sub) {
  await env.SUBSCRIBERS.put("sub:" + chatId, JSON.stringify(sub));
}

export async function handleUpdate(update, env, fetchFn = fetch) {
  const cb = update.callback_query;
  if (cb) {
    const [action, id] = String(cb.data || "").split(":");
    const chatId = cb.message && cb.message.chat && cb.message.chat.id;
    if (chatId && (action === "skip" || action === "watch")) {
      const sub = (await getSub(env, chatId)) || { prefs: { ...DEFAULT_PREFS }, skipped: [], watching: [] };
      sub.skipped = sub.skipped || []; sub.watching = sub.watching || [];
      if (action === "skip" && !sub.skipped.includes(id)) sub.skipped.push(id);
      if (action === "watch" && !sub.watching.includes(id)) sub.watching.push(id);
      await putSub(env, chatId, sub);
      await tg(env, "answerCallbackQuery", { callback_query_id: cb.id,
        text: action === "skip" ? "Skipped. You will not see it again." : "Watching. Deadline reminders are on." }, fetchFn);
    }
    return { ok: true };
  }
  const msg = update.message;
  if (!msg || !msg.chat) return { ok: true };
  const chatId = msg.chat.id;
  const text = String(msg.text || "").trim();
  const [command, arg] = text.split(/\s+/, 2);

  if (command === "/start" || command === "/subscribe") {
    const prefs = arg ? decodePrefs(arg) : sanitizePrefs((await getSub(env, chatId) || {}).prefs || DEFAULT_PREFS);
    const prev = (await getSub(env, chatId)) || {};
    await putSub(env, chatId, { prefs: { ...prefs, active: true }, skipped: prev.skipped || [], watching: prev.watching || [] });
    await send(env, chatId,
      "Hackathon Finder alerts are on.\n\n" + prefsSummary(prefs) +
      "\n\nCommands:\n/matches see matches now\n/prefs country=Nigeria keywords=ai,voice cash=yes min=500 days=30 solo=yes\n/stop turn alerts off\n\nSite: " + SITE, {}, fetchFn);
    return { ok: true };
  }
  if (command === "/stop") {
    const sub = (await getSub(env, chatId)) || { prefs: { ...DEFAULT_PREFS } };
    sub.prefs = { ...sanitizePrefs(sub.prefs), active: false };
    await putSub(env, chatId, sub);
    await send(env, chatId, "Alerts off. Send /subscribe to turn them back on.", {}, fetchFn);
    return { ok: true };
  }
  if (command === "/prefs") {
    const sub = (await getSub(env, chatId)) || { prefs: { ...DEFAULT_PREFS }, skipped: [], watching: [] };
    if (text.split(/\s+/).length > 1) {
      sub.prefs = parsePrefsCommand(text, sub.prefs);
      await putSub(env, chatId, sub);
    }
    await send(env, chatId, "Your preferences:\n\n" + prefsSummary(sub.prefs) +
      "\n\nChange them like this:\n/prefs country=Nigeria keywords=ai,voice cash=yes min=500 days=30 solo=yes", {}, fetchFn);
    return { ok: true };
  }
  if (command === "/matches") {
    const sub = await getSub(env, chatId);
    if (!sub) { await send(env, chatId, "Send /subscribe first.", {}, fetchFn); return { ok: true }; }
    const listings = await fetchListings(env, fetchFn);
    const hits = listings.filter(h => matchesPrefs(h, sub.prefs) && !(sub.skipped || []).includes(h.id)).slice(0, 5);
    if (!hits.length) await send(env, chatId, "No matches right now. Try /prefs with wider days or no keywords.", {}, fetchFn);
    for (const h of hits) await send(env, chatId, formatAlert(h), { reply_markup: alertKeyboard(h) }, fetchFn);
    return { ok: true };
  }
  await send(env, chatId,
    "Hackathon Finder bot.\n/subscribe turn alerts on\n/matches see matches now\n/prefs view or change preferences\n/stop turn alerts off", {}, fetchFn);
  return { ok: true };
}

export async function fetchListings(env, fetchFn = fetch) {
  const r = await fetchFn(env.LIVE_JSON_URL || LIVE_JSON, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error("live.json HTTP " + r.status);
  const data = await r.json();
  return data.listings || [];
}

// Cron: new matches once, deadline reminders at 7, 3 and 1 day. Sent keys in KV stop repeats.
export async function runAlerts(env, fetchFn = fetch, now = new Date()) {
  const listings = await fetchListings(env, fetchFn);
  const subs = await env.SUBSCRIBERS.list({ prefix: "sub:" });
  let sent = 0;
  for (const key of subs.keys) {
    const chatId = key.name.slice(4);
    const sub = await getSub(env, chatId);
    if (!sub || !sub.prefs || sub.prefs.active === false) continue;
    for (const h of listings) {
      if ((sub.skipped || []).includes(h.id)) continue;
      const watching = (sub.watching || []).includes(h.id);
      const due = reminderDue(h, sub.prefs, now);
      const isMatch = matchesPrefs(h, sub.prefs, now);
      const jobs = [];
      if (isMatch) jobs.push(["match", "sent:" + chatId + ":match:" + h.id]);
      if (due && (isMatch || watching)) jobs.push(["reminder", "sent:" + chatId + ":remind" + due + ":" + h.id]);
      for (const [kind, sentKey] of jobs) {
        if (await env.SUBSCRIBERS.get(sentKey)) continue;
        await send(env, chatId, formatAlert(h, kind, now), { reply_markup: alertKeyboard(h) }, fetchFn);
        await env.SUBSCRIBERS.put(sentKey, "1", { expirationTtl: 60 * 60 * 24 * 120 });
        sent++;
      }
    }
  }
  return { sent, listings: listings.length, subscribers: subs.keys.length };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") return Response.json({ ok: true, service: "hackathon-finder-telegram" });
    if (url.pathname !== "/webhook" || request.method !== "POST") return new Response("Not found", { status: 404 });
    if (!env.WEBHOOK_SECRET || request.headers.get("x-telegram-bot-api-secret-token") !== env.WEBHOOK_SECRET) {
      return new Response("Forbidden", { status: 403 });
    }
    const update = await request.json().catch(() => ({}));
    await handleUpdate(update, env);
    return Response.json({ ok: true });
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runAlerts(env));
  },
};
