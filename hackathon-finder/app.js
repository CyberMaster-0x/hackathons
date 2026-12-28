// Hackathon Finder Agent. Sample data, checked 28 December 2026.
// Live checking is not claimed. Every listing must be verified on its own page before joining.
export const SAMPLE_NOTE = "Sample data checked 28 December 2026. Verify prize, deadline and eligibility on the official page before you join.";

export const HACKATHONS = [
  { id:"open-agentic-web", name:"Open Agentic Web Challenge", prizeCurrency:"USD", prize:15000, prizeType:"cash", deadline:"2027-01-12T08:59:00+01:00", deadlineLabel:"12 Jan 2027, 8:59am Lagos", nigeria:true, solo:true, student:"open", themes:["ai agents","web","infrastructure"], required:"Agentic website with a public manifest", risk:"Live site must pass conformance checks without you present.", url:"https://cognizant-agenticweb.devpost.com/" },
  { id:"cosmo", name:"Cosmo Hacks", prizeCurrency:"USD", prize:1700, prizeType:"cash", deadline:"2027-01-18T23:59:00+01:00", deadlineLabel:"18 Jan 2027", nigeria:true, solo:true, student:"check", themes:["ai","web"], required:"Check official rules", risk:"Not joined yet. Confirm eligibility first.", url:"https://devpost.com/hackathons" },
  { id:"neighborhood", name:"Neighborhood Hacks", prizeCurrency:"USD", prize:660, prizeType:"cash", deadline:"2027-01-19T06:45:00+01:00", deadlineLabel:"19 Jan 2027, 6:45am Lagos", nigeria:true, solo:true, student:"students", themes:["social good","web"], required:"Current students", risk:"Gift cards sit beside the cash. Student status must be honest.", url:"https://devpost.com/hackathons" },
  { id:"hackthefashion", name:"HackTheFashion", prizeCurrency:"USD", prize:5000, prizeType:"cash", deadline:"2027-01-22T00:45:00+01:00", deadlineLabel:"22 Jan 2027, 12:45am Lagos", nigeria:true, solo:true, student:"open", themes:["ai","fashion"], required:"Clothsy API for prize eligibility", risk:"Virtual Try On API was halted. Access is unconfirmed.", url:"https://devpost.com/hackathons" },
  { id:"learn-ar", name:"Learn AR with SPECS", prizeCurrency:"USD", prize:2500, prizeType:"cash", deadline:"2027-01-25T23:59:00+01:00", deadlineLabel:"25 Jan 2027", nigeria:true, solo:true, student:"check", themes:["ar","education"], required:"Check official rules", risk:"Not joined yet. Confirm hardware needs first.", url:"https://devpost.com/hackathons" },
  { id:"twilio", name:"Twilio Voice AI", prizeCurrency:"USD", prize:30000, prizeType:"cash headline", deadline:"2027-01-26T02:00:00+01:00", deadlineLabel:"26 Jan 2027, 2:00am Lagos", nigeria:true, solo:true, student:"open", themes:["voice ai","ai agents"], required:"Dialable Twilio number and a live call demo", risk:"Identity verification comes before any number purchase.", url:"https://devpost.com/hackathons" },
  { id:"ventureforge", name:"VentureForge", prizeCurrency:"USD", prize:2000, prizeType:"credits", deadline:"2027-01-04T02:00:00+01:00", deadlineLabel:"4 Jan 2027, 2:00am Lagos", nigeria:true, solo:true, student:"check", themes:["ai","web"], required:"Momen platform", risk:"Headline is platform credit, not cash.", url:"https://devpost.com/hackathons" },
  { id:"silicon-valley", name:"Silicon Valley Buildathon", prizeCurrency:"USD", prize:500, prizeType:"cash", deadline:"2026-12-29T05:45:00+01:00", deadlineLabel:"29 Dec 2026, 5:45am Lagos", nigeria:true, solo:true, student:"students", themes:["ai","education"], required:"Students above legal majority", risk:"Build and judging dates already passed. Late entry may not be judged.", url:"https://silicon-valley-buildathon.devpost.com/" },
];

export function daysLeft(h, now = new Date()) {
  return Math.ceil((new Date(h.deadline) - now) / 86400000);
}
export function searchHackathons({ query = "", cashOnly = false, nigeriaOnly = false, soloOnly = false, withinDays = 0, now = new Date() } = {}) {
  const q = query.trim().toLowerCase();
  return HACKATHONS.filter(h => {
    if (cashOnly && !h.prizeType.startsWith("cash")) return false;
    if (nigeriaOnly && !h.nigeria) return false;
    if (soloOnly && !h.solo) return false;
    if (withinDays && (daysLeft(h, now) < 0 || daysLeft(h, now) > withinDays)) return false;
    if (q && !(h.name + " " + h.themes.join(" ")).toLowerCase().includes(q)) return false;
    return true;
  }).sort((a,b) => new Date(a.deadline) - new Date(b.deadline))
    .map(h => ({ ...h, prizeLabel: money(h.prize), daysLeft: daysLeft(h, now), sample: true }));
}
export function eligibility(h) {
  const flags = [];
  if (!h.prizeType.startsWith("cash")) flags.push("Prize is " + h.prizeType + ", not cash.");
  if (h.student === "students") flags.push("Student gate. Confirm your status honestly.");
  if (h.student === "check") flags.push("Eligibility not fully checked in sample data.");
  flags.push(h.risk);
  return { id: h.id, name: h.name, prize: h.prize, prizeCurrency: h.prizeCurrency, prizeLabel: money(h.prize), prizeType: h.prizeType, nigeria: h.nigeria, solo: h.solo, flags, verdict: h.prizeType.startsWith("cash") ? "Worth a closer look" : "Skip if you need cash" };
}
export function planEntry(h, now = new Date()) {
  const d = daysLeft(h, now);
  return { id: h.id, name: h.name, prize: h.prize, prizeCurrency: h.prizeCurrency, prizeLabel: money(h.prize), prizeType: h.prizeType, daysLeft: d, steps: [
    "Read the official rules and confirm Nigeria eligibility, team size and required technology.",
    "Pick one idea that fits the judging criteria and can be demoed in under three minutes.",
    "Build the smallest working version first, then polish the page and the story.",
    "Record a real demonstration video with movement on screen, not a static picture.",
    "Submit at least one day before the deadline and keep the live link working.",
  ], approval: "A human must approve before joining, agreeing to rules, or submitting." };
}

const approvals = [];
export const App = { page: {
  search: (args) => ({ ok:true, sampleNote: SAMPLE_NOTE, results: searchHackathons(args || {}) }),
  filterEligibility: (args) => ({ ok:true, sampleNote: SAMPLE_NOTE, results: searchHackathons(args || {}).map(eligibility) }),
  plan: (args) => { const h = HACKATHONS.find(x => x.id === (args||{}).id); return h ? { ok:true, ...planEntry(h) } : { ok:false, reason:"Unknown hackathon id. Search first and use an id from the results.", field:"id" }; },
  requestJoinApproval: (args) => { const h = HACKATHONS.find(x => x.id === (args||{}).id);
    if (!h) return { ok:false, reason:"Unknown hackathon id.", field:"id" };
    const rec = { id: h.id, name: h.name, status:"approval requested, nothing joined", at: new Date().toISOString() };
    approvals.push(rec); if (typeof document !== "undefined") renderApproval(rec);
    return { ok:true, ...rec, note:"Demo store only. No registration, no rules agreed, no submission." }; },
  checkJoin: (args) => { const h = HACKATHONS.find(x => x.id === (args||{}).id);
    return h ? { ok:true, name:h.name } : { ok:false, reason:"Unknown hackathon id.", field:"id" }; },
  catalogIds: () => HACKATHONS.map(h => h.id),
}};

export function money(n){ return "$" + n.toLocaleString("en-US") + " USD"; }
function renderApproval(rec){
  const el = document.querySelector("#approval-status");
  if (el) el.textContent = "Approval requested for " + rec.name + ". Nothing has been joined. A human decides next.";
}
function render(){
  const q = document.querySelector("#search").value;
  const cash = document.querySelector("#f-cash").checked;
  const ng = document.querySelector("#f-nigeria").checked;
  const solo = document.querySelector("#f-solo").checked;
  const soon = document.querySelector("#f-soon").checked;
  const results = searchHackathons({ query:q, cashOnly:cash, nigeriaOnly:ng, soloOnly:solo, withinDays: soon ? 30 : 0 });
  const list = document.querySelector("#results");
  list.innerHTML = results.length ? "" : "<p class='empty'>No sample listings match. Loosen one filter.</p>";
  for (const h of results){
    const card = document.createElement("article"); card.className = "card";
    card.innerHTML = `<div class="card-top"><h3></h3><span class="badge ${h.prizeType.startsWith("cash") ? "cash" : "credit"}">${h.prizeType.startsWith("cash") ? "Cash" : "Credits"}</span></div>
      <p class="prize">${money(h.prize)} <span>${h.prizeType}</span></p>
      <p class="meta">Closes ${h.deadlineLabel} · ${h.daysLeft} days left</p>
      <p class="meta">Needs: ${h.required}</p>
      <p class="risk">${h.risk}</p>
      <div class="card-actions"><button type="button" data-plan="${h.id}">Build plan</button>
      <button type="button" class="primary" data-join="${h.id}">Request join approval</button></div>`;
    card.querySelector("h3").textContent = h.name;
    list.append(card);
  }
  document.querySelector("#count").textContent = results.length + " sample listings, soonest first";
  list.querySelectorAll("[data-plan]").forEach(b => b.addEventListener("click", () => showPlan(b.dataset.plan)));
  list.querySelectorAll("[data-join]").forEach(b => b.addEventListener("click", () => confirmJoin(b.dataset.join)));
}
function showPlan(id){
  const h = HACKATHONS.find(x => x.id === id); const p = planEntry(h);
  const el = document.querySelector("#plan");
  el.innerHTML = `<h3>Plan for ${h.name}</h3><p>${p.daysLeft} days left. ${p.approval}</p><ol>${p.steps.map(s=>`<li>${s}</li>`).join("")}</ol>`;
  el.scrollIntoView({ behavior:"smooth", block:"nearest" });
}
function confirmJoin(id){
  const h = HACKATHONS.find(x => x.id === id);
  const dlg = document.querySelector("#join-dialog");
  document.querySelector("#join-text").textContent = "Request approval to join " + h.name + "? This records a request in a demo store only. It does not register you, agree to rules, or submit anything.";
  dlg.showModal();
  document.querySelector("#join-confirm").onclick = () => { dlg.close(); App.page.requestJoinApproval({ id }); };
  document.querySelector("#join-cancel").onclick = () => dlg.close();
}
if (typeof document !== "undefined"){
  document.addEventListener("DOMContentLoaded", () => {
    render();
    ["#search","#f-cash","#f-nigeria","#f-solo","#f-soon"].forEach(s =>
      document.querySelector(s).addEventListener("input", render));
    document.querySelector("#find-btn").addEventListener("click", () =>
      document.querySelector("#results-heading").scrollIntoView({ behavior:"smooth" }));
    document.querySelector("#how-btn").addEventListener("click", () =>
      document.querySelector("#how").scrollIntoView({ behavior:"smooth" }));
  });
}
