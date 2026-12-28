import assert from "node:assert";
import { readFileSync } from "node:fs";
import { searchHackathons, eligibility, planEntry, HACKATHONS, App } from "../app.js";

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
  assert.equal(r.ok, true);
  assert.match(r.note, /No registration/);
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
console.log(passed + " tests passed, 0 failures");
