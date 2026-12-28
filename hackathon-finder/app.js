// Hackathon Finder Agent. Live Devpost listings first, hourly snapshot second,
// labelled sample data last. Every listing must be verified on its own page before joining.
export const SAMPLE_NOTE = "Sample data checked 28 December 2026, shown only because live Devpost data could not be loaded. Verify prize, deadline and eligibility on the official page before you join.";
export const LIVE_NOTE = "Live listings merged and deduplicated from Devpost, DoraHacks and Unstop public APIs in the visitor browser, plus MLH, ETHGlobal and HackerEarth through the hourly snapshot. Listing data often does not carry country eligibility, team size or student gates, so confirm eligibility for your country, solo entry and required technology in the official rules before joining. Headline prizes can mix cash with credits or other rewards, and prizes stay in their listed currency.";
export const DORAHACKS_API = "https://dorahacks.io/api/v1/hub/hackathons?status=ongoing&page=1";
export const DORAHACKS_UPCOMING_API = "https://dorahacks.io/api/v1/hub/hackathons?status=upcoming&page=1";
export const HACKEREARTH_API = "https://www.hackerearth.com/api/community/challenges/compete/";
export const UNSTOP_API = "https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=50&oppstatus=open";
export const DEVPOST_API = "https://devpost.com/api/hackathons?challenge_type%5B%5D=online&status%5B%5D=open&status%5B%5D=upcoming&order_by=deadline&per_page=50";
// Researched 28 December 2026. Only applied when that country is selected.
export const KNOWN_COUNTRY_EXCLUSIONS = {
  "pico-space-program": { Nigeria: "Nigeria was not eligible for solo entry when checked on 28 December 2026." },
  "nebiusaibuilderhackathon": { Nigeria: "Nigeria was not on the eligible country list when checked on 28 December 2026." },
};
export const COUNTRIES = ["Any country","Nigeria","India","United States","United Kingdom","Canada","Germany","France","Netherlands","Spain","Italy","Ireland","Sweden","Poland","Ukraine","Turkey","United Arab Emirates","Saudi Arabia","Egypt","Kenya","Ghana","South Africa","Morocco","Brazil","Mexico","Argentina","Chile","Colombia","Pakistan","Bangladesh","Indonesia","Philippines","Vietnam","Thailand","Malaysia","Singapore","Japan","South Korea","China","Australia","New Zealand"];
export function normalizeCountry(c){ const v=String(c||"").trim(); return !v || /^any( country)?$/i.test(v) ? "" : (COUNTRIES.find(x=>x.toLowerCase()===v.toLowerCase()) || v.replace(/\b\w/g,m=>m.toUpperCase())); }
export function countryStatus(h, country=""){
  const c=normalizeCountry(country); if(!c) return "any";
  if((h.excludedCountries||[]).some(x=>x.toLowerCase()===c.toLowerCase())) return "excluded";
  if((h.eligibleCountries||[]).some(x=>x.toLowerCase()===c.toLowerCase())) return "eligible";
  if(h.access==="in-person" && h.eventCountry && h.eventCountry.toLowerCase()!==c.toLowerCase()) return "in-person elsewhere";
  if(h.access==="in-person") return "in-person";
  return "unknown";
}

export const HACKATHONS = [
  { id:"open-agentic-web", name:"Open Agentic Web Challenge", prizeCurrency:"USD", prize:15000, prizeType:"cash", deadline:"2027-01-12T08:59:00+01:00", deadlineLabel:"12 Jan 2027, 8:59am UTC+1", access:"online", solo:true, student:"open", themes:["ai agents","web","infrastructure"], required:"Agentic website with a public manifest", risk:"Live site must pass conformance checks without you present.", url:"https://cognizant-agenticweb.devpost.com/", sample:true },
  { id:"cosmo", name:"Cosmo Hacks", prizeCurrency:"USD", prize:1700, prizeType:"cash", deadline:"2027-01-18T23:59:00+01:00", deadlineLabel:"18 Jan 2027", access:"online", solo:true, student:"check", themes:["ai","web"], required:"Check official rules", risk:"Not joined yet. Confirm eligibility first.", url:"https://devpost.com/hackathons", sample:true },
  { id:"neighborhood", name:"Neighborhood Hacks", prizeCurrency:"USD", prize:660, prizeType:"cash", deadline:"2027-01-19T06:45:00+01:00", deadlineLabel:"19 Jan 2027, 6:45am UTC+1", access:"online", solo:true, student:"students", themes:["social good","web"], required:"Current students", risk:"Gift cards sit beside the cash. Student status must be honest.", url:"https://devpost.com/hackathons", sample:true },
  { id:"hackthefashion", name:"HackTheFashion", prizeCurrency:"USD", prize:5000, prizeType:"cash", deadline:"2027-01-22T00:45:00+01:00", deadlineLabel:"22 Jan 2027, 12:45am UTC+1", access:"online", solo:true, student:"open", themes:["ai","fashion"], required:"Clothsy API for prize eligibility", risk:"Virtual Try On API was halted. Access is unconfirmed.", url:"https://devpost.com/hackathons", sample:true },
  { id:"learn-ar", name:"Learn AR with SPECS", prizeCurrency:"USD", prize:2500, prizeType:"cash", deadline:"2027-01-25T23:59:00+01:00", deadlineLabel:"25 Jan 2027", access:"online", solo:true, student:"check", themes:["ar","education"], required:"Check official rules", risk:"Not joined yet. Confirm hardware needs first.", url:"https://devpost.com/hackathons", sample:true },
  { id:"twilio", name:"Twilio Voice AI", prizeCurrency:"USD", prize:30000, prizeType:"cash headline", deadline:"2027-01-26T02:00:00+01:00", deadlineLabel:"26 Jan 2027, 2:00am UTC+1", access:"online", solo:true, student:"open", themes:["voice ai","ai agents"], required:"Dialable Twilio number and a live call demo", risk:"Identity verification comes before any number purchase.", url:"https://devpost.com/hackathons", sample:true },
  { id:"ventureforge", name:"VentureForge", prizeCurrency:"USD", prize:2000, prizeType:"credits", deadline:"2027-01-04T02:00:00+01:00", deadlineLabel:"4 Jan 2027, 2:00am UTC+1", access:"online", solo:true, student:"check", themes:["ai","web"], required:"Momen platform", risk:"Headline is platform credit, not cash.", url:"https://devpost.com/hackathons", sample:true },
  { id:"silicon-valley", name:"Silicon Valley Buildathon", prizeCurrency:"USD", prize:500, prizeType:"cash", deadline:"2026-12-29T05:45:00+01:00", deadlineLabel:"29 Dec 2026, 5:45am UTC+1", access:"online", solo:true, student:"students", themes:["ai","education"], required:"Students above legal majority", risk:"Build and judging dates already passed. Late entry may not be judged.", url:"https://silicon-valley-buildathon.devpost.com/", sample:true },
];

export function daysLeft(h, now = new Date()) {
  return Math.ceil((new Date(h.deadline) - now) / 86400000);
}
export const state = { listings: null, source: { mode: "sample", fetchedAt: null, note: SAMPLE_NOTE } };
export function currentListings(){ return state.listings || HACKATHONS; }
export function searchHackathons({ query = "", cashOnly = false, country = "", soloOnly = false, withinDays = 0, now = new Date() } = {}, listings = currentListings()) {
  const q = query.trim().toLowerCase();
  return listings.filter(h => {
    if (cashOnly && !h.prizeType.startsWith("cash")) return false;
    const cs = countryStatus(h, country); if (cs === "excluded" || cs === "in-person elsewhere") return false;
    if (soloOnly && h.solo === false) return false;
    if (withinDays && (daysLeft(h, now) < 0 || daysLeft(h, now) > withinDays)) return false;
    if (q && !(h.name + " " + (h.organization || "") + " " + h.themes.join(" ")).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a,b) => new Date(a.deadline) - new Date(b.deadline))
    .map(h => ({ ...h, country: normalizeCountry(country) || "Any country", countryStatus: countryStatus(h, country), prizeLabel: money(h.prize, h.prizeCurrency), daysLeft: daysLeft(h, now), sample: h.sample === true }));
}
export function eligibility(h, country = "") {
  const flags = [];
  if (!h.prizeType.startsWith("cash")) flags.push("Prize is " + h.prizeType + ", not cash.");
  if (h.prizeType === "cash headline") flags.push("Headline prize can mix cash with credits or other rewards. Check the prize breakdown.");
  if (h.inviteOnly) flags.push("Invite only. " + (h.inviteNote || "You need an invitation to enter."));
  const c = normalizeCountry(country), cs = countryStatus(h, c);
  if (cs === "excluded") flags.push(c + " eligibility: excluded. " + ((h.exclusionNotes||{})[c] || ""));
  else if (cs === "in-person elsewhere") flags.push("In person in " + h.eventCountry + ". Travel and visa rules apply from " + c + ".");
  else if (cs === "in-person") flags.push("In person event. Confirm the venue country, travel and visa rules before building.");
  else if (c) flags.push(c + " eligibility is not in the listing data. Confirm it in the official rules before building.");
  else flags.push("Country eligibility is not in the listing data. Select your country and confirm it in the official rules before building.");
  if (h.solo === "unknown") flags.push("Team size is not in the listing data. Confirm solo entry in the rules.");
  if (h.student === "students") flags.push("Student gate. Confirm your status honestly.");
  if (h.student === "check") flags.push("Student or age gate not in the listing data. Check the rules.");
  if (h.risk) flags.push(h.risk);
  const verdict = !h.prizeType.startsWith("cash") ? "Skip if you need cash"
    : h.inviteOnly || cs === "excluded" || cs === "in-person elsewhere" ? "Skip unless the gate opens for you"
    : "Worth a closer look, confirm eligibility first";
  return { id: h.id, name: h.name, url: h.url, prize: h.prize, prizeCurrency: h.prizeCurrency, prizeLabel: money(h.prize, h.prizeCurrency), prizeType: h.prizeType, country: c || "Any country", countryStatus: cs, solo: h.solo, inviteOnly: !!h.inviteOnly, sample: h.sample === true, flags, verdict };
}
export function planEntry(h, now = new Date(), country = "") {
  const d = daysLeft(h, now);
  return { id: h.id, name: h.name, url: h.url, prize: h.prize, prizeCurrency: h.prizeCurrency, prizeLabel: money(h.prize, h.prizeCurrency), prizeType: h.prizeType, country: normalizeCountry(country) || "Any country", daysLeft: d, steps: [
    "Read the official rules and confirm eligibility for " + (normalizeCountry(country) || "your country") + ", team size and required technology.",
    "Pick one idea that fits the judging criteria and can be demoed in under three minutes.",
    "Build the smallest working version first, then polish the page and the story.",
    "Record a real demonstration video with movement on screen, not a static picture.",
    "Submit at least one day before the deadline and keep the live link working.",
  ], approval: "A human must approve before joining, agreeing to rules, or submitting." };
}

const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
export function parseDeadline(period) {
  // Devpost shapes: "Nov 11, 2026 - Jan 11, 2027", "Dec 01 - 31, 2026", "Dec 08 - 29, 2026"
  const parts = String(period || "").split(" - ");
  if (parts.length < 2) return null;
  const start = parts[0].trim(), end = parts[parts.length - 1].trim();
  const grab = (t) => { const m = t.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})(?:,\s*(\d{4}))?/); return m ? { mon: MONTHS[m[1]], day: +m[2], year: m[3] ? +m[3] : null } : null; };
  const s0 = grab(start); let e = grab(end);
  if (!e) { const m = end.match(/^(\d{1,2})(?:,\s*(\d{4}))?$/); if (m && s0) e = { mon: s0.mon, day: +m[1], year: m[2] ? +m[2] : s0.year }; }
  if (!e) return null;
  if (!e.year) e.year = s0 && s0.year ? s0.year + (e.mon < s0.mon ? 1 : 0) : new Date().getUTCFullYear();
  const d = new Date(Date.UTC(e.year, e.mon, e.day, 23, 59, 59));
  const label = d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return { deadline: d.toISOString(), deadlineLabel: label + " (Devpost closing date, check exact time)" };
}
export function normalizeDevpost(h) {
  const url = /^https:\/\/[a-z0-9-]+\.devpost\.com\/?$/i.test(h.url || "") ? h.url : "https://devpost.com/hackathons";
  const slug = (url.match(/https:\/\/([a-z0-9-]+)\.devpost\.com/i) || [])[1] || ("devpost-" + h.id);
  const prizeMatch = String(h.prize_amount || "").match(/data-currency-value>([\d,]+)/);
  const prize = prizeMatch ? parseInt(prizeMatch[1].replace(/,/g, ""), 10) : 0;
  const cash = (h.prizes_counts && h.prizes_counts.cash) || 0;
  const other = (h.prizes_counts && h.prizes_counts.other) || 0;
  const dl = parseDeadline(h.submission_period_dates) || { deadline: new Date(Date.now() + 86400000).toISOString(), deadlineLabel: h.time_left_to_submission || "Check official page" };
  const exclusions = KNOWN_COUNTRY_EXCLUSIONS[slug] || {};
  return {
    id: slug, name: String(h.title || "Untitled hackathon").trim(), organization: h.organization_name || "",
    prizeCurrency: "USD", prize, prizeType: cash > 0 && prize > 0 ? (other > 0 ? "cash headline" : "cash") : "non cash",
    deadline: dl.deadline, deadlineLabel: dl.deadlineLabel, timeLeftLabel: h.time_left_to_submission || "",
    access:"online", excludedCountries:Object.keys(exclusions), exclusionNotes:exclusions,
    solo: "unknown", student: "check", inviteOnly: !!h.invite_only,
    inviteNote: h.eligibility_requirement_invite_only_description || "",
    themes: (h.themes || []).map(t => String(t.name || "").toLowerCase()),
    required: "Check official rules for required technology and team size.",
    risk: "Confirm eligibility for your country in the official rules before building.", location: "Online",
    registrations: h.registrations_count || 0, url, sample: false, source: "devpost",
  };
}
export function slugify(t){ return String(t||"hackathon").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60) || "hackathon"; }
function isoLabel(iso){ const d=new Date(iso); return isNaN(d) ? "Check official page" : d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}) + " (closing date, check exact time)"; }
function baseListing(o){ return { prizeCurrency:"USD", prize:0, prizeType:"non cash", access:"online", excludedCountries:[], eligibleCountries:[], eventCountry:"", solo:"unknown", student:"check", inviteOnly:false, themes:[], required:"Check official rules for required technology and team size.", risk:"Confirm eligibility for your country in the official rules before building.", registrations:0, sample:false, location:"Online", organization:"", ...o }; }
export function normalizeDoraHacks(h){
  const uname = h.uname || h.slug || slugify(h.title || h.name);
  const end = h.timeline_end || h.end_time || h.endTime || h.submission_end_time || h.deadline;
  const deadline = typeof end === "number" ? new Date(end * (end < 1e12 ? 1000 : 1)).toISOString() : (end || new Date(Date.now()+86400000).toISOString());
  const prize = Number(h.bonus_price || h.prize_pool || h.total_prize || 0) || 0;
  const virtual = /virtual|online/i.test(h.venue_form || h.participation_form || h.location || "Virtual");
  return baseListing({ id:"dora-"+uname, name:String(h.title||h.name||"Untitled hackathon").trim(), organization:(h.owner && h.owner.name)||h.organizer_name||h.organization||"", prizeCurrency: /^[A-Z]{3}$/.test(h.bonus_token||"") ? h.bonus_token : "USD",
    prize, prizeType: prize>0 ? "cash headline" : "non cash", deadline, deadlineLabel: isoLabel(deadline),
    access: virtual ? "online" : "in-person", location: virtual ? "Online" : (h.venue_form||h.participation_form||"In person"),
    themes: [].concat(h.field||[], typeof h.tags==="string" ? h.tags.split(",") : (h.tags||[]), h.ecosystem ? String(h.ecosystem).split(",") : []).map(t=>String(t.name||t).trim().toLowerCase()).filter(Boolean),
    registrations: h.hackers_count||h.participants_count||0,
    risk: virtual ? "DoraHacks prizes are often paid in tokens. Confirm cash value and eligibility for your country in the official rules." : "In person event. Confirm venue country, travel and visa rules before building.",
    url:"https://dorahacks.io/hackathon/"+uname, source:"dorahacks" });
}
export function normalizeUnstop(h){
  const prizes = Array.isArray(h.prizes) ? h.prizes : [];
  const cashPrizes = prizes.filter(x => Number(x.cash) > 0);
  const currency = (cashPrizes[0] && cashPrizes[0].currencyCode) || "INR";
  const prize = cashPrizes.filter(x => (x.currencyCode||currency) === currency).reduce((a,x)=>a+Number(x.cash||0),0);
  const online = /online/i.test(h.region || "");
  const deadline = h.end_date || new Date(Date.now()+86400000).toISOString();
  const team = h.regnRequirements || {};
  return baseListing({ id:"unstop-"+h.id, name:String(h.title||"Untitled hackathon").trim(),
    organization:(h.organisation && h.organisation.name) || "", prize, prizeCurrency: currency,
    prizeType: prize>0 ? "cash" : "non cash", deadline, deadlineLabel: isoLabel(deadline),
    access: online ? "online" : "in-person", eventCountry: online ? "" : "India", location: online ? "Online" : (h.region || "In person, India"),
    solo: team.min_team_size === 1 || team.max_team_size === 1 ? true : "unknown",
    themes: (h.skills||[]).map(x=>String(x.skill_name||x.skill||"").toLowerCase()).filter(Boolean).slice(0,6),
    registrations: h.registerCount || h.reg_count || 0,
    risk: online ? "Unstop is India centred. Confirm eligibility for your country and prize payout country in the official rules." : "Offline event, likely in India. Confirm travel and visa rules before building.",
    url: /^https:\/\/unstop\.com\//.test(h.seo_url||"") ? h.seo_url : "https://unstop.com/hackathons", source:"unstop" });
}
export function normalizeHackerEarth(h){
  const deadline = h.end ? new Date(/Z$|[+-]\d\d:?\d\d$/.test(h.end) ? h.end : h.end + "Z").toISOString() : new Date(Date.now()+86400000).toISOString();
  const url = /^https:\/\/www\.hackerearth\.com\//.test(h.url||"") ? h.url : "https://www.hackerearth.com/challenges/hackathon/" + (h.slug||"");
  return baseListing({ id:"hackerearth-"+(h.slug||slugify(h.title)), name:String(h.title||"Untitled hackathon").trim(),
    organization:h.company_name||"", deadline, deadlineLabel: isoLabel(deadline),
    solo: h.min_team_size === 1 ? true : "unknown", themes:["hackerearth", String(h.type||"hackathon").toLowerCase()],
    registrations:h.subscription_count||0, url, source:"hackerearth",
    risk:"Prize is not in the HackerEarth listing feed. Confirm prize, cash value and eligibility for your country on the official page." });
}
// Rows already normalized by the hourly snapshot script (MLH, ETHGlobal, HackerEarth).
export function normalizeGeneric(h){
  const { nigeria, nigeriaNote, ...rest } = h || {};
  const out = baseListing({ ...rest, id: h.id || (h.source+"-"+slugify(h.name)), deadlineLabel: h.deadlineLabel || isoLabel(h.deadline), sample:false });
  if (!h.access) out.access = nigeria === false || (h.location && h.location !== "Online") ? "in-person" : "online";
  if (/Nigeria/i.test(out.risk || "")) out.risk = out.access === "in-person" ? "In person event. Confirm venue country, travel and visa rules before building." : "Confirm eligibility for your country in the official rules before building.";
  return out;
}
export function dedupeListings(listings){
  const byKey = new Map();
  for (const h of listings) {
    const titleKey = slugify(h.name).split("-").filter(w => !/^(19|20)\d\d$/.test(w) && w !== "hackathon" && w !== "hack").join("-");
    const key = titleKey + "|" + String(h.deadline||"").slice(0,10);
    const prev = byKey.get(key);
    if (!prev) { byKey.set(key, { ...h, sources:[h.source] }); continue; }
    const richer = (h.prize||0) > (prev.prize||0) || (h.registrations||0) > (prev.registrations||0) ? h : prev;
    byKey.set(key, { ...richer, sources:[...new Set([...(prev.sources||[prev.source]), h.source])] });
  }
  return [...byKey.values()].sort((a,b)=>new Date(a.deadline)-new Date(b.deadline));
}
async function fetchJson(url, fetchFn, timeoutMs = 9000) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const r = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined });
    if (!r || !r.ok) throw new Error("HTTP " + (r && r.status));
    return await r.json();
  } finally { if (timer) clearTimeout(timer); }
}
export async function fetchLiveListings(fetchFn = fetch) {
  const perSource = {};
  const jobs = [
    ["devpost", async () => {
      const first = await fetchJson(DEVPOST_API, fetchFn);
      let rows = Array.isArray(first.hackathons) ? first.hackathons : [];
      const total = (first.meta && first.meta.total_count) || rows.length;
      for (let page = 2; rows.length < total && page <= 4; page++) {
        const next = await fetchJson(DEVPOST_API + "&page=" + page, fetchFn);
        if (!Array.isArray(next.hackathons) || !next.hackathons.length) break;
        rows = rows.concat(next.hackathons);
      }
      if (!rows.length) throw new Error("no listings");
      return rows.map(normalizeDevpost);
    }],
    ["dorahacks", async () => {
      const rows = [];
      for (const url of [DORAHACKS_API, DORAHACKS_UPCOMING_API]) {
        const data = await fetchJson(url, fetchFn);
        const list = data.results || data.data || data.hackathons || [];
        if (Array.isArray(list)) rows.push(...list);
      }
      const out = rows.filter(h => h.uname || h.slug).map(normalizeDoraHacks);
      if (!out.length) throw new Error("no listings");
      return out;
    }],
    ["unstop", async () => {
      const data = await fetchJson(UNSTOP_API, fetchFn);
      const rows = (data.data && data.data.data) || [];
      if (!rows.length) throw new Error("no listings");
      return rows.map(normalizeUnstop);
    }],
    ["hackerearth", async () => {
      const data = await fetchJson(HACKEREARTH_API, fetchFn);
      const rows = (data.data || []).filter(h => /hackathon/i.test(h.type||"") && new Date(h.end) > new Date());
      if (!rows.length) throw new Error("no listings");
      return rows.map(normalizeHackerEarth);
    }],
  ];
  const settled = await Promise.allSettled(jobs.map(([,fn]) => fn()));
  let listings = [];
  settled.forEach((r,i) => { const name = jobs[i][0];
    if (r.status === "fulfilled") { perSource[name] = { ok:true, count:r.value.length }; listings = listings.concat(r.value); }
    else perSource[name] = { ok:false, error:String(r.reason && r.reason.message || r.reason) };
  });
  // Snapshot carries MLH, ETHGlobal and HackerEarth, which have no browser friendly API.
  let snap = null;
  try {
    snap = await fetchJson(new URL("live.json?v=20261228c", import.meta.url).href, fetchFn);
    const snapRows = [].concat((snap.listings||[]).map(normalizeGeneric),
      listings.length ? [] : (snap.hackathons||[]).map(normalizeDevpost));
    if (snapRows.length) { listings = listings.concat(snapRows);
      perSource.snapshot = { ok:true, count:snapRows.length, fetchedAt:snap.fetchedAt||null };
      for (const r of snapRows) { const k=r.source||"snapshot"; if (!perSource[k] || !perSource[k].ok) perSource[k]={ok:true,count:(perSource[k]&&perSource[k].count||0)+1,via:"snapshot"}; } }
  } catch (e) { perSource.snapshot = { ok:false, error:String(e.message||e) }; }
  if (listings.length) {
    const deduped = dedupeListings(listings);
    const liveCount = ["devpost","dorahacks","unstop","hackerearth"].filter(k => perSource[k] && perSource[k].ok && !perSource[k].via).length;
    return { listings: deduped, source: { mode: liveCount ? "live" : "snapshot", fetchedAt: new Date().toISOString(), note: LIVE_NOTE, total: deduped.length, perSource } };
  }
  return { listings: HACKATHONS, source: { mode: "sample", fetchedAt: null, note: SAMPLE_NOTE, perSource } };
}
let livePromise = null, liveAt = 0;
export function ensureLive(fetchFn) {
  if (typeof window === "undefined" && !fetchFn) return Promise.resolve(state.source);
  if (livePromise && Date.now() - liveAt < 10 * 60 * 1000) return livePromise;
  liveAt = Date.now();
  livePromise = fetchLiveListings(fetchFn).then(({ listings, source }) => {
    state.listings = listings && listings.length ? listings : HACKATHONS; state.source = source;
    if (typeof document !== "undefined") render();
    return source;
  }).catch(() => { state.listings = HACKATHONS; if (typeof document !== "undefined") render(); return state.source; });
  return livePromise;
}
export function findListing(id) { return currentListings().find(x => x.id === id) || HACKATHONS.find(x => x.id === id); }

const approvals = [];
export const App = { page: {
  search: async (args) => { await ensureLive(); return { ok:true, source: state.source, note: state.source.note, results: searchHackathons(args || {}) }; },
  filterEligibility: async (args) => { await ensureLive(); return { ok:true, source: state.source, note: state.source.note, results: searchHackathons(args || {}).map(h => eligibility(h, (args||{}).country)) }; },
  plan: async (args) => { await ensureLive(); const h = findListing((args||{}).id); return h ? { ok:true, source: state.source, ...planEntry(h, new Date(), (args||{}).country) } : { ok:false, reason:"Unknown hackathon id. Search first and use an id from the results.", field:"id" }; },
  requestJoinApproval: (args) => { const h = findListing((args||{}).id);
    if (!h) return { ok:false, reason:"Unknown hackathon id. Search first and use an id from the results.", field:"id" };
    const rec = { id: h.id, name: h.name, url: h.url, status:"approval recorded, nothing joined yet", at: new Date().toISOString() };
    approvals.push(rec); if (typeof document !== "undefined") renderApproval(rec);
    return { ok:true, success:true, ...rec, note:"Approval recorded in demo store only. Open the official page to register yourself. No registration, no rules agreed, no submission was done here." }; },
  checkJoin: (args) => { const h = findListing((args||{}).id);
    return h ? { ok:true, name:h.name } : { ok:false, reason:"Unknown hackathon id. Search first and use an id from the results.", field:"id" }; },
  catalogIds: () => currentListings().map(h => h.id),
}};

export function money(n, currency = "USD"){ const sym = { USD:"$", INR:"\u20B9", EUR:"\u20AC", GBP:"\u00A3" }[currency] || ""; return sym + Number(n||0).toLocaleString("en-US") + " " + currency; }
function esc(v){ return String(v||"").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function renderApproval(rec){
  const el = document.querySelector("#approval-status");
  if (!el) return;
  el.innerHTML = "<strong>Approval recorded for " + esc(rec.name) + ".</strong> Nothing has been joined yet. Register yourself on the official page: " +
    '<a href="' + esc(rec.url) + '" target="_blank" rel="noopener">Open official page</a>';
  el.scrollIntoView({ behavior:"smooth", block:"center" });
}
function render(){
  if (!document.querySelector("#search")) return;
  const q = document.querySelector("#search")?.value || "";
  const cash = !!document.querySelector("#f-cash")?.checked;
  const country = document.querySelector("#f-country")?.value || "";
  const solo = !!document.querySelector("#f-solo")?.checked;
  const soon = !!document.querySelector("#f-soon")?.checked;
  const results = searchHackathons({ query:q, cashOnly:cash, country, soloOnly:solo, withinDays: soon ? 30 : 0 });
  const list = document.querySelector("#results");
  list.innerHTML = results.length ? "" : "<p class='empty'>No listings match. Loosen one filter.</p>";
  for (const h of results){
    const card = document.createElement("article"); card.className = "card";
    card.innerHTML = `<div class="card-top"><h3></h3><span class="badge ${h.prizeType.startsWith("cash") ? "cash" : "credit"}">${h.prizeType.startsWith("cash") ? "Cash" : "Non cash"}</span></div>
      <p class="prize">${money(h.prize, h.prizeCurrency)} <span>${h.prizeType}</span></p>
      <p class="meta">Closes ${h.deadlineLabel} · ${h.daysLeft} days left</p>
      <p class="meta">Needs: ${h.required}</p>
      <p class="meta">${h.countryStatus === "excluded" ? esc(h.country) + ": excluded, see risk" : h.countryStatus === "eligible" ? esc(h.country) + ": eligible in listing data" : h.countryStatus === "in-person elsewhere" ? "In person in " + esc(h.eventCountry) : h.countryStatus === "in-person" ? "In person, confirm venue country" : h.country === "Any country" ? "Country eligibility: select your country, then confirm in official rules" : esc(h.country) + ": confirm in official rules"}${h.inviteOnly ? " · Invite only" : ""}${h.registrations ? " · " + h.registrations.toLocaleString("en-US") + " registered" : ""}</p>
      <p class="meta">${h.location || "Online"} · Source: ${(h.sources||[h.source||"sample"]).join(", ")}</p>
      <p class="meta"><a href="${h.url}" target="_blank" rel="noopener">Official page</a></p>
      <p class="risk">${h.risk}</p>
      <div class="card-actions"><button type="button" data-plan="${h.id}">Build plan</button>
      <button type="button" class="primary" data-join="${h.id}">Request join approval</button></div>`;
    card.querySelector("h3").textContent = h.name;
    list.append(card);
  }
  const counts = {}; for (const h of results) for (const src of (h.sources||[h.source||"sample"])) counts[src]=(counts[src]||0)+1;
  const countLabel = Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+" "+v).join(", ");
  document.querySelector("#count").textContent = results.length + " listings (" + countLabel + "), soonest first";
  list.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => showPlan(b.dataset.plan)));
  list.querySelectorAll("[data-join]").forEach(b => b.addEventListener("click", () => confirmJoin(b.dataset.join)));
}
function showPlan(id){
  const h = findListing(id); if (!h) return; const p = planEntry(h, new Date(), document.querySelector("#f-country")?.value || "");
  const el = document.querySelector("#plan");
  el.innerHTML = `<h3>Plan for ${h.name}</h3><p>${p.daysLeft} days left. ${p.approval}</p><ol>${p.steps.map(s=>`<li>${s}</li>`).join("")}</ol>`;
  el.scrollIntoView({ behavior:"smooth", block:"nearest" });
}
function confirmJoin(id){
  const h = findListing(id); if (!h) return;
  const dlg = document.querySelector("#join-dialog");
  document.querySelector("#join-text").textContent = "Request approval to join " + h.name + "? This records a request in a demo store only. It does not register you, agree to rules, or submit anything.";
  dlg.showModal();
  document.querySelector("#join-confirm").onclick = () => { dlg.close(); const r = App.page.requestJoinApproval({ id }); if (r.ok && r.url) window.open(r.url, "_blank", "noopener"); };
  document.querySelector("#join-cancel").onclick = () => dlg.close();
}
if (typeof document !== "undefined"){
  document.addEventListener("DOMContentLoaded", () => {
    const sel = document.querySelector("#f-country");
    if (sel && !sel.options.length) for (const c of COUNTRIES) sel.add(new Option(c, c));
    render();
    ensureLive();
    ["#search","#f-cash","#f-country","#f-solo","#f-soon"].forEach(s =>
      document.querySelector(s)?.addEventListener("input", render));
    document.querySelector("#find-btn")?.addEventListener("click", () =>
      document.querySelector("#results-heading").scrollIntoView({ behavior:"smooth" }));
    document.querySelector("#how-btn")?.addEventListener("click", () =>
      document.querySelector("#how").scrollIntoView({ behavior:"smooth" }));
  });
}
