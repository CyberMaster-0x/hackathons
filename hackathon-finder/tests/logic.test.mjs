import assert from "node:assert";
import { readFileSync } from "node:fs";
import { searchHackathons, eligibility, planEntry, HACKATHONS, App, money } from "../app.js";

const now = new Date("2026-12-28T12:00:00+01:00");
let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log("pass", name); };

check("cash only drops credits", () => {
  const r = searchHackathons({ cashOnly: true, now });
  assert.ok(r.length > 0 && r.every(h => h.prizeType.startsWith("cash")));
  assert.ok(!r.some(h => h.id === "ventureforge"));
});
check("soonest first", () => {
  const r = searchHackathons({ now });
  const times = r.map(h => new Date(h.deadline).getTime());
  assert.deepEqual(times, [...times].sort((a,b) => a-b));
});
check("theme search", () => {
  assert.ok(searchHackathons({ query: "voice", now }).some(h => h.id === "twilio"));
});
check("within days window", () => {
  assert.ok(searchHackathons({ withinDays: 30, now }).every(h => h.daysLeft <= 30 && h.daysLeft >= 0));
});
check("eligibility flags credits", () => {
  const e = eligibility(HACKATHONS.find(h => h.id === "ventureforge"));
  assert.match(e.verdict, /Skip/);
  assert.ok(e.flags.some(f => f.includes("not cash")));
});
check("plan has approval rule", () => {
  const p = planEntry(HACKATHONS[0], now);
  assert.equal(p.steps.length, 5);
  assert.match(p.approval, /human must approve/i);
});
check("join approval is demo only", () => {
  const r = App.page.requestJoinApproval({ id: "cosmo" });
  assert.equal(r.ok, true); assert.equal(r.success, true);
  assert.match(r.url, /^https:\/\//);
  assert.match(r.note, /official page to register yourself/);
  assert.equal(App.page.requestJoinApproval({ id: "nope" }).ok, false);
});
check("manifest shape", () => {
  const m = JSON.parse(readFileSync(new URL("../agent-manifest.json", import.meta.url)));
  assert.equal(m.networks.length, 1);
  assert.equal(m.networks[0].front_man, "finder");
  assert.deepEqual(m.actions.agentTools, ["search_hackathons","filter_eligibility","plan_entry","request_join_approval"]);
  assert.ok(m.llm_router.byok_router && m.peer_policy);
});
check("network has three agents and grounded tools", () => {
  const n = JSON.parse(readFileSync(new URL("../hackathon_finder.network.json", import.meta.url)));
  const agents = n.tools.filter(t => t.instructions);
  assert.deepEqual(agents.map(a => a.name), ["finder","eligibility","planner"]);
  const refs = new Set(n.tools.map(t => t.name));
  for (const a of agents) for (const t of a.tools) assert.ok(refs.has(t), t);
  assert.ok(!JSON.stringify(n).includes("${"), "no substitutions");
});
check("no keys in published files", () => {
  for (const f of ["../agent-manifest.json","../hackathon_finder.network.json","../index.html","../app.js"]) {
    const s = readFileSync(new URL(f, import.meta.url), "utf8");
    assert.ok(!/sk-[A-Za-z0-9]{20,}/.test(s), f);
  }
});

check("prizes keep listed currency, never converted", () => {
  assert.equal(money(15000), "$15,000 USD");
  const r = searchHackathons({ now });
  assert.ok(r.every(h => h.prizeCurrency === "USD" && h.prizeLabel.startsWith("$") && h.prizeLabel.endsWith(" USD")));
  assert.equal(r.find(h => h.id === "open-agentic-web").prizeLabel, "$15,000 USD");
  const e = eligibility(HACKATHONS[0]);
  assert.equal(e.prizeLabel, "$15,000 USD");
  const n = JSON.parse(readFileSync(new URL("../hackathon_finder.network.json", import.meta.url)));
  for (const a of n.tools.filter(t => t.instructions)) {
    assert.match(a.instructions, /US dollars \(USD\)/);
    assert.match(a.instructions, /Never convert the amount/); assert.ok(!/Nigeria|Lagos/.test(a.instructions));
  }
  assert.ok(!JSON.stringify(r).includes("\u20a6"));
});
console.log(passed + " tests passed, 0 failures");

import { normalizeDevpost, parseDeadline, fetchLiveListings } from "../app.js";
import { readFileSync as read2 } from "node:fs";
check("devpost deadline shapes", () => {
  assert.equal(parseDeadline("Nov 11, 2026 - Jan 11, 2027").deadline.slice(0,10), "2027-01-11");
  assert.equal(parseDeadline("Dec 01 - 31, 2026").deadline.slice(0,10), "2026-12-31");
  assert.equal(parseDeadline("Dec 08 - 29, 2026").deadline.slice(0,10), "2026-12-29");
});
const raw = (over={}) => ({ id:1, title:"Test AI Hack", url:"https://test-ai.devpost.com/", submission_period_dates:"Dec 01, 2026 - Jan 20, 2027", time_left_to_submission:"23 days left", prize_amount:'$<span data-currency-value>5,000</span>', prizes_counts:{cash:2,other:1}, themes:[{name:"Machine Learning/AI"}], registrations_count:10, organization_name:"Org", invite_only:false, ...over });
check("normalize live listing", () => {
  const h = normalizeDevpost(raw());
  assert.equal(h.id, "test-ai"); assert.equal(h.prize, 5000); assert.equal(h.prizeType, "cash headline");
  assert.equal(h.access, "online"); assert.equal(h.sample, false);
  assert.ok(eligibility(h).flags.some(f => f.includes("Country eligibility is not in")));
  assert.ok(eligibility(h, "India").flags.some(f => f.includes("India eligibility is not in")));
  assert.equal(normalizeDevpost(raw({prize_amount:'$<span data-currency-value>0</span>', prizes_counts:{cash:0,other:3}})).prizeType, "non cash");
});
check("country defaults any, known exclusions only for selected country", () => {
  const pico = normalizeDevpost(raw({ url:"https://pico-space-program.devpost.com/" }));
  assert.deepEqual(pico.excludedCountries, ["Nigeria"]);
  assert.equal(searchHackathons({ now }, [pico]).length, 1);
  assert.equal(searchHackathons({ country:"India", now }, [pico]).length, 1);
  const r = searchHackathons({ country:"Nigeria", now }, [pico, normalizeDevpost(raw())]);
  assert.deepEqual(r.map(x=>x.id), ["test-ai"]);
  assert.equal(r[0].country, "Nigeria"); assert.equal(r[0].countryStatus, "unknown");
});
const stub = (handler) => async (url) => handler(String(url));
check("fetch live direct", async () => {});
const liveDirect = await fetchLiveListings(stub(async () => ({ ok:true, json: async () => ({ hackathons:[raw()], meta:{ total_count:1 } }) })));
check("fetch live direct result", () => { assert.equal(liveDirect.source.mode, "live"); assert.equal(liveDirect.listings[0].name, "Test AI Hack"); });
const liveSnap = await fetchLiveListings(stub(async (url) => url.includes("live.json")
  ? { ok:true, json: async () => ({ fetchedAt:"2026-12-28T14:28:00Z", hackathons:[raw()] }) }
  : { ok:false, status:403, json: async () => ({}) }));
check("fetch snapshot fallback labelled", () => { assert.equal(liveSnap.source.mode, "snapshot"); assert.equal(liveSnap.source.perSource.snapshot.ok, true); });
const liveSample = await fetchLiveListings(stub(async () => { throw new Error("blocked"); }));
check("fetch sample fallback labelled", () => { assert.equal(liveSample.source.mode, "sample"); assert.match(liveSample.source.note, /Sample data/); assert.ok(liveSample.listings.every(h => h.sample)); });
check("seeded snapshot has real listings", () => {
  const snap = JSON.parse(read2(new URL("../live.json", import.meta.url), "utf8"));
  assert.ok(snap.listings.length >= 100);
  const names = snap.listings.map(h => h.name);
  assert.ok(names.includes("Open Agentic Web Challenge") && names.includes("Twilio Voice AI Hackathon"));
  assert.ok(snap.listings.every(h => h.deadline && h.url.startsWith("https://")));
});
console.log("live tests done, total " + passed + " checks");

import { normalizeDoraHacks, normalizeUnstop, dedupeListings } from "../app.js";
check("dorahacks normalize", () => {
  const h = normalizeDoraHacks({ uname:"agents-onchain", title:"Agents Onchain", bonus_price:25000, end_time:1798761600, participation_form:"Virtual", hackers_count:500, field:[{name:"AI"}] });
  assert.equal(h.id, "dora-agents-onchain"); assert.equal(h.prizeType, "cash headline"); assert.equal(h.access, "online");
  assert.match(eligibility(h).flags.join(" "), /tokens/);
});
check("unstop normalize inr and offline", () => {
  const h = normalizeUnstop({ id:9, title:"Campus Hack", region:"offline", end_date:"2027-01-20T00:00:00+05:30", seo_url:"https://unstop.com/hackathons/campus-hack-9", organisation:{name:"IIT"}, prizes:[{cash:50000,currencyCode:"INR"},{cash:25000,currencyCode:"INR"}], skills:[{skill_name:"AI"}] });
  assert.equal(h.prize, 75000); assert.equal(h.prizeCurrency, "INR"); assert.equal(h.access, "in-person"); assert.equal(h.eventCountry, "India");
  assert.ok(searchHackathons({cashOnly:true,now},[h])[0].prizeLabel.endsWith(" INR"));
  assert.equal(searchHackathons({country:"United Kingdom",now},[h]).length, 0); assert.equal(searchHackathons({country:"India",now},[h]).length, 1); assert.equal(searchHackathons({now},[h]).length, 1);
});
check("dedupe across sources", () => {
  const a = normalizeDevpost(raw({ title:"AI Agents Hackathon 2027", url:"https://ai-agents.devpost.com/", submission_period_dates:"Dec 01, 2026 - Jan 20, 2027" }));
  const b = normalizeDoraHacks({ uname:"ai-agents", title:"AI Agents Hack", bonus_price:9000, end_time:Date.parse("2027-01-20T23:59:59Z")/1000, participation_form:"Virtual" });
  const c = normalizeUnstop({ id:3, title:"Other Hack", region:"online", end_date:"2027-01-20T00:00:00+05:30", seo_url:"https://unstop.com/hackathons/other-3", prizes:[{cash:100,currencyCode:"USD"}] });
  const out = dedupeListings([a,b,c]);
  assert.equal(out.length, 2);
  const merged = out.find(x => x.sources.length === 2);
  assert.deepEqual(merged.sources.sort(), ["devpost","dorahacks"]);
});
check("seeded snapshot multi source", () => {
  const snap = JSON.parse(read2(new URL("../live.json", import.meta.url), "utf8"));
  const sources = new Set(snap.listings.map(x => x.source));
  for (const src of ["devpost","dorahacks","unstop","mlh","ethglobal","hackerearth"]) assert.ok(sources.has(src), src);
  assert.ok(snap.listings.length >= 100);
});
console.log("multi source tests done, total " + passed + " checks");
check("developer graph and log collapsed, chat visible outside", () => {
  const html = read2(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<details class="developer-details">\s*<summary>Developer details<\/summary>\s*<div data-ns-slot="agents"><\/div>\s*<\/details>/);
  assert.ok(!/<details class="developer-details"[^>]*\bopen\b/.test(html), "developer details must start closed");
  const chatAt = html.indexOf('data-ns-slot="chat"');
  const developerAt = html.indexOf('class="developer-details"');
  assert.ok(chatAt > -1 && developerAt > chatAt, "chat slot stays outside and before developer details");
  const site = read2(new URL("../site.js", import.meta.url), "utf8");
  assert.match(site, /localStorage\.setItem\("nsweb-dev", "0"\)/);
});
console.log("developer details tests done, total " + passed + " checks");
check("saved API key never rendered, settings collapsed", () => {
  const ui = read2(new URL("../runtime/ui.js", import.meta.url), "utf8");
  assert.deepEqual([...ui.matchAll(/keyEl\.value\s*=\s*([^;]+);/g)].map(m => m[1]), ['""'], "key field only ever cleared");
  assert.match(ui, /setSavedKey\(loadTabByokSetup\(selectedProfile\)\.key\)/);
  assert.match(ui, /Saved key hidden\. Paste a new key to replace it/);
  assert.match(ui, /<details class="ns-settings">/);
  assert.match(ui, /disclosure\.open = false/);
  const line = read2(new URL("../runtime/in-use-line.js", import.meta.url), "utf8");
  assert.ok(!line.includes("key ending") && !line.includes("slice(-4)"), "no key ending shown");
  assert.match(line, /key saved hidden/);
  const html = read2(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(!/<details class="assistant-settings"[^>]*\bopen\b/.test(html), "settings start collapsed");
});
console.log("api key privacy tests done, total " + passed + " checks");
