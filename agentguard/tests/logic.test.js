const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../logic.js");

test("sharing sensitive data externally is high or critical risk", () => {
  const r = L.computeRisk({ type: "share", external: true, sensitive: true, irreversible: true });
  assert.ok(r.score >= 85, "score " + r.score);
  assert.equal(r.level, "Critical");
  assert.ok(r.factors.length >= 3);
});

test("internal reversible meeting is low risk", () => {
  const r = L.computeRisk({ type: "meeting", knownContact: true, reversible: true });
  assert.ok(r.score < 35, "score " + r.score);
  assert.equal(r.level, "Low");
});

test("spend above the limit warns, over 3x blocks", () => {
  const warn = L.evaluatePolicies({ type: "spend", amount: 240 }, { spendLimit: 100 });
  assert.equal(warn.verdict, "needs-approval");
  const block = L.evaluatePolicies({ type: "spend", amount: 2400 }, { spendLimit: 100 });
  assert.equal(block.verdict, "blocked");
  const ok = L.evaluatePolicies({ type: "spend", amount: 45, knownContact: true }, { spendLimit: 100 });
  assert.equal(ok.verdict, "allowed");
});

test("policy toggles change the verdict", () => {
  const email = { type: "email", external: true };
  assert.equal(L.evaluatePolicies(email, { externalEmail: "block" }).verdict, "blocked");
  assert.equal(L.evaluatePolicies(email, { externalEmail: "approval" }).verdict, "needs-approval");
  const del = { type: "delete", irreversible: true };
  assert.equal(L.evaluatePolicies(del, { deleteFiles: "block" }).verdict, "blocked");
  const share = { type: "share", external: true };
  assert.equal(L.evaluatePolicies(share, { shareData: "block" }).verdict, "blocked");
});

test("editing a spend down unblocks it and lowers risk", () => {
  const before = { type: "spend", amount: 650, external: true };
  const after = { type: "spend", amount: 80, external: true };
  assert.equal(L.evaluatePolicies(before, {}).verdict, "blocked");
  assert.notEqual(L.evaluatePolicies(after, {}).verdict, "blocked");
  assert.ok(L.computeRisk(after, {}).score < L.computeRisk(before, {}).score);
});

test("auto approve only fires for low risk allowed actions when enabled", () => {
  const meeting = { type: "meeting", knownContact: true, reversible: true };
  assert.equal(L.shouldAutoApprove(meeting, { autoApproveLowRisk: true }), true);
  assert.equal(L.shouldAutoApprove(meeting, { autoApproveLowRisk: false }), false);
  const share = { type: "share", external: true, sensitive: true };
  assert.equal(L.shouldAutoApprove(share, { autoApproveLowRisk: true }), false);
});

test("stats count decisions, time saved and money protected", () => {
  const s = L.computeStats([
    { type: "email", status: "approved" },
    { type: "spend", status: "approved", amount: 45 },
    { type: "spend", status: "blocked", amount: 2400 },
    { type: "delete", status: "pending", edited: true },
  ]);
  assert.equal(s.pending, 1);
  assert.equal(s.approved, 2);
  assert.equal(s.blocked, 1);
  assert.equal(s.edited, 1);
  assert.equal(s.moneyProtected, 2400);
  assert.equal(s.moneyApproved, 45);
  assert.equal(s.minutesSaved, 27);
  assert.ok(s.costSaved > 0);
});

test("formatting helpers", () => {
  assert.equal(L.formatMoney(2400), "$2,400");
  assert.equal(L.formatMinutes(45), "45 min");
  assert.equal(L.formatMinutes(90), "1h 30m");
});

test("risk distribution counts every action in a band", () => {
  const d = L.riskDistribution([
    { type: "meeting", knownContact: true, reversible: true },
    { type: "share", external: true, sensitive: true, irreversible: true },
    { type: "spend", amount: 90, external: true },
  ], {});
  assert.equal(d.reduce((s, b) => s + b.count, 0), 3);
  assert.equal(d.find(b => b.level === "Low").count, 1);
  assert.equal(d.find(b => b.level === "High").count, 1);
  assert.equal(d.find(b => b.level === "Critical").count, 1);
});

test("type verdict counts split pending approved blocked", () => {
  const rows = L.typeVerdictCounts([
    { type: "spend", status: "blocked", amount: 2400 },
    { type: "spend", status: "approved", amount: 45 },
    { type: "email", status: "pending" },
  ]);
  const spend = rows.find(r => r.type === "spend");
  assert.deepEqual([spend.pending, spend.approved, spend.blocked, spend.total], [0, 1, 1, 2]);
  assert.equal(rows.find(r => r.type === "email").pending, 1);
  assert.equal(rows.length, 5);
});

test("money protected series is cumulative in decision order", () => {
  const s = L.moneyProtectedSeries([
    { type: "spend", status: "blocked", amount: 2400, title: "Wire", decidedSeq: 2 },
    { type: "spend", status: "blocked", amount: 240, title: "Ads", decidedSeq: 1 },
    { type: "spend", status: "approved", amount: 45, title: "Tool", decidedSeq: 3 },
    { type: "delete", status: "blocked", title: "Wipe", decidedSeq: 4 },
  ]);
  assert.deepEqual(s.map(p => p.total), [240, 2640]);
  assert.deepEqual(L.moneyProtectedSeries([]), []);
});

test("decision summary counts pass warn block", () => {
  const { checks } = L.evaluatePolicies({ type: "spend", amount: 2400, external: true, irreversible: true }, {});
  const s = L.decisionSummary(checks);
  assert.equal(s.total, checks.length);
  assert.ok(s.block >= 1);
  assert.equal(s.pass + s.warn + s.block, s.total);
});

test("audit CSV is chronological and escapes quotes and commas", () => {
  const csv = L.auditToCsv([
    { time: "10:00:02", kind: "blocked", text: 'You blocked: "Wire", protecting $2,400.' },
    { time: "10:00:01", kind: "proposed", text: "Agent proposed: Wire" },
  ]);
  const lines = csv.trim().split("\r\n");
  assert.equal(lines[0], "time,kind,event");
  assert.ok(lines[1].startsWith("10:00:01,proposed,"));
  assert.ok(lines[2].includes('""Wire""'));
  assert.ok(lines[2].startsWith('10:00:02,blocked,"'));
});
