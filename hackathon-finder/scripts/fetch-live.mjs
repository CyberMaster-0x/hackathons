// Hourly multi source snapshot for Hackathon Finder.
// Sources: Devpost, DoraHacks, Unstop public APIs, plus MLH, ETHGlobal and
// HackerEarth public pages, which have no browser friendly API. One source
// failing never sinks the rest. Output is normalized, deduplicated listings
// in live.json beside the site, same origin so no CORS issue.
import { writeFileSync } from "node:fs";
import { normalizeDevpost, normalizeDoraHacks, normalizeUnstop, normalizeGeneric, dedupeListings, slugify } from "../app.js";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
async function get(url, headers = {}) {
  const r = await fetch(url, { headers: { Accept: "application/json,text/html", "User-Agent": UA, ...headers } });
  if (!r.ok) throw new Error(url + " HTTP " + r.status);
  return r;
}
async function getJson(url, headers) { return (await get(url, headers)).json(); }

// Recursively harvest event like objects from embedded JSON in a page.
function harvest(node, out = [], depth = 0) {
  if (!node || depth > 8 || out.length > 400) return out;
  if (Array.isArray(node)) { for (const x of node) harvest(x, out, depth + 1); return out; }
  if (typeof node === "object") {
    const name = node.name || node.title;
    const start = node.startTime || node.start_time || node.startDate || node.start_date || node.startsAt;
    const end = node.endTime || node.end_time || node.endDate || node.end_date || node.endsAt || start;
    if (typeof name === "string" && name.length > 3 && start && end) out.push({ name, start, end, node });
    for (const v of Object.values(node)) harvest(v, out, depth + 1);
  }
  return out;
}
function embeddedJson(html) {
  const chunks = [];
  for (const m of html.matchAll(/<script[^>]*type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) chunks.push(m[1]);
  const next = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (next) chunks.push(next[1]);
  const out = [];
  for (const c of chunks) { try { harvest(JSON.parse(c), out); } catch {} }
  return out;
}
function toIso(v) { const d = typeof v === "number" ? new Date(v * (v < 1e12 ? 1000 : 1)) : new Date(v); return isNaN(d) ? null : d.toISOString(); }
function pageListings(events, source, urlFor, onlineTest) {
  const seen = new Set(), out = [];
  for (const e of events) {
    const deadline = toIso(e.end); if (!deadline || new Date(deadline) < new Date()) continue;
    const id = source + "-" + slugify(e.name);
    if (seen.has(id)) continue; seen.add(id);
    const n = e.node || {};
    const loc = String(n.location || n.city?.name || n.venue || n.displayed_location?.location || "");
    const online = onlineTest ? onlineTest(e, loc) : /online|virtual|remote/i.test(loc + " " + e.name);
    out.push(normalizeGeneric({ id, name: e.name.trim(), source, deadline,
      url: urlFor(e), location: online ? "Online" : (loc || "In person"),
      nigeria: online ? "unknown" : false,
      themes: [source === "ethglobal" ? "web3 ethereum" : source === "mlh" ? "student beginner" : "coding challenge"],
      risk: online ? "Confirm Nigeria eligibility in the official rules before building."
                   : "In person event. Confirm travel, visa and Nigeria eligibility before building." }));
  }
  return out;
}

const fetchers = {
  devpost: async () => {
    const base = "https://devpost.com/api/hackathons?challenge_type%5B%5D=online&status%5B%5D=open&status%5B%5D=upcoming&order_by=deadline&per_page=50";
    let rows = [], total = Infinity;
    for (let page = 1; rows.length < total && page <= 4; page++) {
      const data = await getJson(base + "&page=" + page);
      if (!data.hackathons?.length) break;
      rows = rows.concat(data.hackathons); total = data.meta?.total_count || rows.length;
    }
    return rows.map(normalizeDevpost);
  },
  dorahacks: async () => {
    const rows = [];
    for (const status of ["ongoing", "upcoming"]) {
      const data = await getJson(`https://dorahacks.io/api/hackathon/?status=${status}&page=1`, { Referer: "https://dorahacks.io/" });
      rows.push(...(data.results || data.data || []));
    }
    return rows.filter(h => h.uname || h.slug).map(normalizeDoraHacks);
  },
  unstop: async () => {
    const data = await getJson("https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=50&oppstatus=open");
    return (data.data?.data || []).map(normalizeUnstop);
  },
  ethglobal: async () => {
    const html = await (await get("https://ethglobal.com/events", { RSC: "1" })).text();
    let events = embeddedJson(html);
    const i = html.indexOf('"events":[');
    if (i >= 0) { // Flight payload: balanced bracket slice
      let depth = 0, j = i + 9;
      for (; j < html.length; j++) { if (html[j] === "[") depth++; else if (html[j] === "]" && --depth === 0) break; }
      try { harvest(JSON.parse(html.slice(i + 9, j + 1)), events); } catch {}
    }
    events = events.filter(e => !e.node.type || e.node.type === "hackathon");
    return pageListings(events, "ethglobal",
      e => "https://ethglobal.com/events/" + (e.node.slug || slugify(e.name)),
      (e, loc) => e.node.virtual === true || /online|virtual/i.test(loc));
  },
  mlh: async () => {
    const year = new Date().getUTCFullYear() + (new Date().getUTCMonth() >= 10 ? 1 : 0);
    const html = await (await get(`https://mlh.com/seasons/${year}/events`)).text();
    const events = embeddedJson(html);
    return pageListings(events, "mlh", () => `https://mlh.com/seasons/${year}/events`,
      (e, loc) => /online|virtual|global hack week/i.test(loc + " " + e.name));
  },
  hackerearth: async () => {
    const html = await (await get("https://www.hackerearth.com/challenges/")).text();
    const events = embeddedJson(html);
    return pageListings(events, "hackerearth", e => {
      const u = e.node.url || e.node.challenge_url || "";
      return /^https:\/\/www\.hackerearth\.com\//.test(u) ? u : "https://www.hackerearth.com/challenges/";
    }, () => true);
  },
};

const perSource = {}; let listings = [];
for (const [name, fn] of Object.entries(fetchers)) {
  try { const rows = await fn(); perSource[name] = { ok: true, count: rows.length }; listings = listings.concat(rows); }
  catch (e) { perSource[name] = { ok: false, error: String(e.message || e) }; }
  console.log(name, perSource[name]);
}
if (!listings.length) throw new Error("All sources failed, keeping old snapshot");
const deduped = dedupeListings(listings);
writeFileSync(new URL("../live.json", import.meta.url),
  JSON.stringify({ fetchedAt: new Date().toISOString(), source: "Multi source snapshot: Devpost, DoraHacks, Unstop, MLH, ETHGlobal, HackerEarth", perSource, total: deduped.length, listings: deduped }, null, 1) + "\n");
console.log("wrote", deduped.length, "deduplicated listings");
