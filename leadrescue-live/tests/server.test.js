import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createApp, extractSellerCode, stripSellerCode } from "../src/server.js";

let base, server, cookie, csrf, seller;
const sentViaTwilio = [];

before(async () => {
  const app = createApp({
    dbPath: ":memory:",
    env: {
      NODE_ENV: "test",
      LEADRESCUE_WHATSAPP_NUMBER: "14155238886",
      TWILIO_SANDBOX_JOIN_CODE: "test-join-code",
      PUBLIC_BASE_URL: "https://leadrescue.example.com",
      TWILIO_ACCOUNT_SID: "ACtest",
      TWILIO_AUTH_TOKEN: "test-auth-token",
      TWILIO_WHATSAPP_FROM: "whatsapp:+14155238886",
      META_VERIFY_TOKEN: "meta-verify",
      META_APP_SECRET: "meta-secret",
    },
    fetchImpl: async (url, options) => {
      sentViaTwilio.push({ url, options });
      return { ok: true, json: async () => ({ sid: "SMtest123" }) };
    },
  });
  server = app.server;
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call(path, { method = "GET", body, headers = {}, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie && setCookie.includes("lr_session=") && !setCookie.includes("lr_session=;")) {
    cookie = setCookie.split(";")[0];
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* xml or html */ }
  return { status: res.status, json, text, headers: res.headers };
}

test("seller code extraction and stripping", () => {
  assert.equal(extractSellerCode("LR-K7M2QX Hello, price please"), "LR-K7M2QX");
  assert.equal(extractSellerCode("hello there"), "");
  assert.equal(stripSellerCode("LR-K7M2QX Hello, price please", "LR-K7M2QX"), "Hello, price please");
});

test("health and public config expose no secrets", async () => {
  const health = await call("/api/health");
  assert.equal(health.json.ok, true);
  assert.equal(health.json.twilioReady, true);
  const config = await call("/api/config");
  assert.equal(config.json.sharedWhatsappNumber, "14155238886");
  assert.equal(config.json.sandboxMode, true);
  assert.ok(!JSON.stringify(config.json).includes("test-auth-token"));
});

test("signup creates seller with code, link and session", async () => {
  const res = await call("/api/auth/signup", { method: "POST", body: { email: "ada@example.com", password: "password123", businessName: "Ada Fabrics" } });
  assert.equal(res.status, 201);
  seller = res.json.seller;
  csrf = res.json.csrfToken;
  assert.match(seller.sellerCode, /^LR-[A-Z2-9]{6}$/);
  assert.ok(seller.customerLink.startsWith("https://wa.me/14155238886?text="));
  assert.ok(decodeURIComponent(seller.customerLink).includes(seller.sellerCode));
  const me = await call("/api/me");
  assert.equal(me.json.seller.email, "ada@example.com");
});

test("duplicate email and wrong password are rejected", async () => {
  const dup = await call("/api/auth/signup", { method: "POST", body: { email: "ada@example.com", password: "password123", businessName: "Other" } });
  assert.equal(dup.status, 409);
  const bad = await call("/api/auth/login", { method: "POST", body: { email: "ada@example.com", password: "wrong-password" } });
  assert.equal(bad.status, 401);
});

function twilioSignature(params) {
  const url = "https://leadrescue.example.com/webhooks/twilio";
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  return createHmac("sha1", "test-auth-token").update(data).digest("base64");
}
async function twilioInbound(params) {
  return call("/webhooks/twilio", {
    method: "POST",
    raw: new URLSearchParams(params).toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Twilio-Signature": twilioSignature(params) },
  });
}

test("twilio webhook routes by seller code, then by phone, and ranks", async () => {
  const first = await twilioInbound({
    From: "whatsapp:+2348035550142", ProfileName: "Chinedu",
    Body: `${seller.sellerCode} Hello, I want the Toyota Sienna. Budget ₦9.5m, I am in Kano, inspect tomorrow please`,
    MessageSid: "SM1",
  });
  assert.equal(first.status, 200);
  assert.ok(first.text.includes("Ada Fabrics"));

  // Second message has no code. Phone routing must still find the seller.
  const second = await twilioInbound({
    From: "whatsapp:+2348035550142", ProfileName: "Chinedu",
    Body: "I am ready to pay today if it is available", MessageSid: "SM2",
  });
  assert.ok(second.text.includes("Ada Fabrics"));

  const cold = await twilioInbound({
    From: "whatsapp:+2347055550198", ProfileName: "Blessing",
    Body: `${seller.sellerCode} just checking lace price, maybe later, no rush`, MessageSid: "SM3",
  });
  assert.equal(cold.status, 200);

  const leads = await call("/api/leads");
  assert.equal(leads.json.leads.length, 2);
  assert.equal(leads.json.leads[0].name, "Chinedu");
  assert.equal(leads.json.leads[0].band, "hot");
  assert.equal(leads.json.leads[0].messageCount, 2);
  assert.equal(leads.json.leads[0].budget, 9500000);
  assert.ok(leads.json.leads[0].replyDraft.includes("Chinedu"));
  assert.equal(leads.json.stats.waiting, 2);
});

test("unknown code gets routing help, bad signature is rejected", async () => {
  const unknown = await twilioInbound({ From: "whatsapp:+2349000000000", Body: "hello price please", MessageSid: "SM4" });
  assert.ok(unknown.text.includes("seller code"));
  const params = { From: "whatsapp:+2348035550142", Body: "hi", MessageSid: "SM5" };
  const bad = await call("/webhooks/twilio", {
    method: "POST", raw: new URLSearchParams(params).toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Twilio-Signature": "bogus" },
  });
  assert.equal(bad.status, 403);
});

test("seller reply sends through Twilio and marks contacted, CSRF enforced", async () => {
  const leads = await call("/api/leads");
  const lead = leads.json.leads[0];
  const noCsrf = await call(`/api/leads/${lead.id}/reply`, { method: "POST", body: { text: "Hello" } });
  assert.equal(noCsrf.status, 403);
  const sent = await call(`/api/leads/${lead.id}/reply`, {
    method: "POST", body: { text: "Hello Chinedu, the Sienna is available for inspection tomorrow." },
    headers: { "X-CSRF-Token": csrf },
  });
  assert.equal(sent.status, 200);
  assert.equal(sentViaTwilio.length, 1);
  assert.ok(sentViaTwilio[0].options.body.includes("whatsapp%3A%2B2348035550142"));
  const after = await call(`/api/leads/${lead.id}`);
  assert.equal(after.json.lead.status, "contacted");
  assert.equal(after.json.messages.filter((m) => m.direction === "out").length, 1);
  assert.equal(after.json.messages.filter((m) => m.direction === "in").length, 2);
});

test("manual lead add works for other channels", async () => {
  const res = await call("/api/leads/manual", {
    method: "POST", headers: { "X-CSRF-Token": csrf },
    body: { text: "Hello, how much is the ankara dress? Budget 25k, Ibadan, need it this weekend. - Funmi" },
  });
  assert.equal(res.status, 201);
  const leads = await call("/api/leads");
  assert.ok(leads.json.leads.some((l) => l.name === "Funmi"));
});

test("meta webhook verify handshake and signed ingest", async () => {
  const verify = await call("/webhooks/meta?hub.mode=subscribe&hub.verify_token=meta-verify&hub.challenge=abc123");
  assert.equal(verify.status, 200);
  assert.equal(verify.text, "abc123");
  const payload = JSON.stringify({
    entry: [{ changes: [{ value: {
      contacts: [{ wa_id: "2348125550177", profile: { name: "Tunde" } }],
      messages: [{ from: "2348125550177", id: "wamid.1", type: "text", text: { body: `${seller.sellerCode} Do you have iPhone 14 Pro? I can pay now, Bodija` } }],
    } }] }],
  });
  const signature = "sha256=" + createHmac("sha256", "meta-secret").update(payload).digest("hex");
  const res = await call("/webhooks/meta", {
    method: "POST", raw: payload,
    headers: { "Content-Type": "application/json", "X-Hub-Signature-256": signature },
  });
  assert.equal(res.status, 200);
  const leads = await call("/api/leads");
  const tunde = leads.json.leads.find((l) => l.name === "Tunde");
  assert.ok(tunde);
  assert.equal(tunde.provider, "meta");
  const badSig = await call("/webhooks/meta", {
    method: "POST", raw: payload,
    headers: { "Content-Type": "application/json", "X-Hub-Signature-256": "sha256=bogus" },
  });
  assert.equal(badSig.status, 403);
});

test("landing page and SPA routes serve", async () => {
  const home = await call("/");
  assert.ok(home.text.includes("LeadRescue"));
  const appRoute = await call("/app");
  assert.ok(appRoute.text.includes("LeadRescue"));
});
