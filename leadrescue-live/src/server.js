// LeadRescue Live: free public WhatsApp lead inbox.
//
// How it works for real people:
// 1. A seller signs up free and gets a seller code, for example LR-K7M2QX,
//    plus a customer link: https://wa.me/<shared number>?text=LR-K7M2QX%20Hello...
// 2. The seller puts that link on Instagram, TikTok, status and receipts.
// 3. A customer taps it and sends the first WhatsApp message. The code in
//    that message routes the customer to the right seller. Later messages
//    from the same phone route automatically, no code needed again.
// 4. Every message is ranked. The seller opens LeadRescue, sees the hottest
//    buyer first, edits the ready reply if they want, and sends it back
//    through WhatsApp from inside the app.
//
// Providers: Twilio WhatsApp (sandbox today, approved sender later) and
// Meta WhatsApp Cloud API. Both webhooks feed the same ingest path.
// Secrets come from environment variables only. Nothing secret in code.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, scryptSync, timingSafeEqual, createHash, createHmac } from "node:crypto";
import { openDb } from "./db.js";
import { parseEnquiry, buildReply, buildFollowUp, normalizePhoneIntl } from "./ranking.js";

const PUBLIC_DIR = fileURLToPath(new URL("../public/", import.meta.url));
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };

const id = () => randomBytes(12).toString("hex");
const now = () => new Date().toISOString();
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [, salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0 O 1 I L confusion
function makeSellerCode(db) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let suffix = "";
    const bytes = randomBytes(6);
    for (const b of bytes) suffix += CODE_ALPHABET[b % CODE_ALPHABET.length];
    const code = `LR-${suffix}`;
    if (!db.prepare("SELECT id FROM sellers WHERE seller_code = ?").get(code)) return code;
  }
  throw new Error("Could not allocate a seller code");
}

// A seller code anywhere near the start of the first message routes it.
export function extractSellerCode(text) {
  const m = String(text || "").toUpperCase().match(/\bLR-([A-Z2-9]{6})\b/);
  return m ? `LR-${m[1]}` : "";
}
export function stripSellerCode(text, code) {
  if (!code) return String(text || "").trim();
  return String(text || "").replace(new RegExp(code.replace("-", "[- ]?"), "i"), "").replace(/^[\s:,-]+/, "").trim();
}

function normalizeCustomerPhone(raw) {
  const digits = String(raw || "").replace(/^whatsapp:/i, "").replace(/\D/g, "");
  if (!digits) return "";
  const ng = normalizePhoneIntl(digits);
  return ng || digits; // keep other countries as international digits
}

export function createApp(options = {}) {
  const env = options.env || process.env;
  const db = openDb(options.dbPath || env.DATABASE_PATH || "data/leadrescue.db");
  const fetchImpl = options.fetchImpl || fetch;
  const isProd = env.NODE_ENV === "production";

  const config = {
    // Public, safe to show: the shared LeadRescue WhatsApp number customers
    // message, and the Twilio sandbox join code while on the sandbox.
    sharedWhatsappNumber: (env.LEADRESCUE_WHATSAPP_NUMBER || "").replace(/\D/g, ""),
    sandboxJoinCode: env.TWILIO_SANDBOX_JOIN_CODE || "",
    publicBaseUrl: (env.PUBLIC_BASE_URL || "").replace(/\/$/, ""),
    twilio: {
      accountSid: env.TWILIO_ACCOUNT_SID || "",
      authToken: env.TWILIO_AUTH_TOKEN || "",
      from: env.TWILIO_WHATSAPP_FROM || "", // whatsapp:+14155238886 sandbox, or approved sender
    },
    meta: {
      verifyToken: env.META_VERIFY_TOKEN || "",
      appSecret: env.META_APP_SECRET || "",
      accessToken: env.META_ACCESS_TOKEN || "",
      phoneNumberId: env.META_PHONE_NUMBER_ID || "",
    },
  };
  const twilioReady = Boolean(config.twilio.accountSid && config.twilio.authToken && config.twilio.from);
  const metaReady = Boolean(config.meta.accessToken && config.meta.phoneNumberId);

  // Simple in memory rate limit for auth and webhooks.
  const hits = new Map();
  function rateLimited(key, limit, windowMs) {
    const t = Date.now();
    const list = (hits.get(key) || []).filter((x) => t - x < windowMs);
    list.push(t);
    hits.set(key, list);
    return list.length > limit;
  }

  function sendJson(res, status, body, extraHeaders = {}) {
    const payload = JSON.stringify(body);
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(payload), ...extraHeaders });
    res.end(payload);
  }
  function readBody(req, limit = 1_000_000) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0;
      req.on("data", (c) => { size += c.length; if (size > limit) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
      req.on("end", () => resolve(Buffer.concat(chunks)));
      req.on("error", reject);
    });
  }
  async function readJson(req) {
    const buf = await readBody(req);
    if (!buf.length) return {};
    return JSON.parse(buf.toString("utf8"));
  }

  function sessionFromRequest(req) {
    const cookie = req.headers.cookie || "";
    const match = cookie.match(/(?:^|;\s*)lr_session=([^;]+)/);
    if (!match) return null;
    const tokenHash = sha256(decodeURIComponent(match[1]));
    const row = db.prepare(
      "SELECT s.csrf_token, s.expires_at, u.id, u.email, u.business_name, u.seller_code, u.plan FROM sessions s JOIN sellers u ON u.id = s.seller_id WHERE s.token_hash = ?"
    ).get(tokenHash);
    if (!row || row.expires_at < now()) return null;
    return { seller: { id: row.id, email: row.email, businessName: row.business_name, sellerCode: row.seller_code, plan: row.plan }, csrfToken: row.csrf_token, tokenHash };
  }
  function startSession(res, sellerId) {
    const token = randomBytes(32).toString("hex");
    const csrfToken = randomBytes(24).toString("hex");
    const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    db.prepare("INSERT INTO sessions (token_hash, seller_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
      .run(sha256(token), sellerId, csrfToken, expires, now());
    res.setHeader("Set-Cookie", `lr_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}${isProd ? "; Secure" : ""}`);
    return csrfToken;
  }
  function requireAuth(req, res, { csrf = false } = {}) {
    const session = sessionFromRequest(req);
    if (!session) { sendJson(res, 401, { error: "Please log in first." }); return null; }
    if (csrf && req.headers["x-csrf-token"] !== session.csrfToken) {
      sendJson(res, 403, { error: "Your session needs a refresh. Reload the page and try again." });
      return null;
    }
    return session;
  }

  function customerLink(seller) {
    if (!config.sharedWhatsappNumber) return "";
    const text = `${seller.sellerCode} Hello ${seller.businessName}, I am interested in what you sell.`;
    return `https://wa.me/${config.sharedWhatsappNumber}?text=${encodeURIComponent(text)}`;
  }
  function sellerView(seller) {
    return { ...seller, customerLink: customerLink(seller) };
  }

  function leadView(row, seller) {
    const lead = {
      id: row.id, customerPhone: row.customer_phone, name: row.customer_name,
      source: row.source, provider: row.provider, status: row.status,
      score: row.score, band: row.band, product: row.product, budget: row.budget,
      location: row.location, urgency: row.urgency, reasons: JSON.parse(row.reasons_json || "[]"),
      raw: row.raw_text, messageCount: row.message_count,
      createdAt: row.created_at, lastMessageAt: row.last_message_at,
      phone: row.customer_phone,
    };
    lead.replyDraft = buildReply(lead, { name: seller.businessName });
    lead.followUpDraft = buildFollowUp(lead, { name: seller.businessName });
    return lead;
  }

  // The one ingest path every provider feeds. Returns { routed, leadId }.
  function ingestMessage({ provider, fromPhone, fromName, text, providerId }) {
    const phone = normalizeCustomerPhone(fromPhone);
    const body = String(text || "").trim();
    if (!phone || !body) return { routed: false, reason: "empty" };

    const code = extractSellerCode(body);
    let seller = null;
    if (code) seller = db.prepare("SELECT * FROM sellers WHERE seller_code = ?").get(code);
    if (!seller) {
      const route = db.prepare("SELECT seller_id FROM customer_routes WHERE customer_phone = ?").get(phone);
      if (route) seller = db.prepare("SELECT * FROM sellers WHERE id = ?").get(route.seller_id);
    }
    if (!seller) return { routed: false, reason: "no_seller_code" };

    const cleanText = stripSellerCode(body, code) || body;
    db.prepare("INSERT INTO customer_routes (customer_phone, seller_id, updated_at) VALUES (?, ?, ?) ON CONFLICT(customer_phone) DO UPDATE SET seller_id = excluded.seller_id, updated_at = excluded.updated_at")
      .run(phone, seller.id, now());

    const existing = db.prepare("SELECT * FROM leads WHERE seller_id = ? AND customer_phone = ?").get(seller.id, phone);
    const combined = existing ? `${existing.raw_text}\n${cleanText}` : cleanText;
    const parsed = parseEnquiry(combined);
    const name = parsed.name || fromName || (existing && existing.customer_name) || "";
    const at = now();

    let leadId;
    if (existing) {
      leadId = existing.id;
      db.prepare(`UPDATE leads SET customer_name = ?, provider = ?, score = ?, band = ?, product = ?, budget = ?,
        location = ?, urgency = ?, reasons_json = ?, raw_text = ?, message_count = message_count + 1, last_message_at = ?
        WHERE id = ?`)
        .run(name, provider, parsed.score, parsed.band, parsed.product, parsed.budget, parsed.location,
          parsed.urgency, JSON.stringify(parsed.reasons), combined, at, leadId);
    } else {
      leadId = id();
      db.prepare(`INSERT INTO leads (id, seller_id, customer_phone, customer_name, source, provider, status, score, band,
        product, budget, location, urgency, reasons_json, raw_text, message_count, created_at, last_message_at)
        VALUES (?, ?, ?, ?, 'whatsapp', ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`)
        .run(leadId, seller.id, phone, name, provider, parsed.score, parsed.band, parsed.product, parsed.budget,
          parsed.location, parsed.urgency, JSON.stringify(parsed.reasons), combined, at, at);
    }
    db.prepare("INSERT INTO messages (id, lead_id, seller_id, direction, body, provider, provider_id, created_at) VALUES (?, ?, ?, 'in', ?, ?, ?, ?)")
      .run(id(), leadId, seller.id, cleanText, provider, providerId || "", at);
    return { routed: true, leadId, sellerCode: seller.seller_code, businessName: seller.business_name, score: parsed.score, band: parsed.band };
  }

  async function sendWhatsAppReply(lead, text) {
    const to = lead.customer_phone;
    if (lead.provider === "meta" && metaReady) {
      const res = await fetchImpl(`https://graph.facebook.com/v21.0/${config.meta.phoneNumberId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${config.meta.accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error?.message || "Meta WhatsApp send failed");
      return { provider: "meta", providerId: data.messages?.[0]?.id || "" };
    }
    if (twilioReady) {
      const form = new URLSearchParams({
        From: config.twilio.from.startsWith("whatsapp:") ? config.twilio.from : `whatsapp:${config.twilio.from}`,
        To: `whatsapp:+${to}`,
        Body: text,
      });
      const res = await fetchImpl(`https://api.twilio.com/2010-04-01/Accounts/${config.twilio.accountSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(`${config.twilio.accountSid}:${config.twilio.authToken}`).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Twilio WhatsApp send failed");
      return { provider: "twilio", providerId: data.sid || "" };
    }
    const err = new Error("WhatsApp sending is not connected on this server yet. The owner must add the Twilio or Meta keys in the server settings.");
    err.code = "provider_not_configured";
    throw err;
  }

  function verifyTwilioSignature(req, params) {
    if (!config.twilio.authToken) return true; // local dev without keys
    const signature = req.headers["x-twilio-signature"];
    if (!signature) return false;
    const url = config.publicBaseUrl ? `${config.publicBaseUrl}/webhooks/twilio` : `https://${req.headers.host}/webhooks/twilio`;
    const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
    const expected = createHmac("sha1", config.twilio.authToken).update(data).digest("base64");
    const a = Buffer.from(expected), b = Buffer.from(String(signature));
    return a.length === b.length && timingSafeEqual(a, b);
  }

  async function handleApi(req, res, url) {
    const path = url.pathname;
    const ip = req.socket.remoteAddress || "unknown";

    if (path === "/api/health" && req.method === "GET") {
      return sendJson(res, 200, { ok: true, service: "leadrescue-live", twilioReady, metaReady, sharedNumberSet: Boolean(config.sharedWhatsappNumber), time: now() });
    }
    if (path === "/api/config" && req.method === "GET") {
      return sendJson(res, 200, {
        sharedWhatsappNumber: config.sharedWhatsappNumber,
        sandboxJoinCode: config.sandboxJoinCode,
        sandboxMode: Boolean(config.sandboxJoinCode),
        sendingReady: twilioReady || metaReady,
      });
    }

    if (path === "/api/auth/signup" && req.method === "POST") {
      if (rateLimited(`signup:${ip}`, 10, 3600_000)) return sendJson(res, 429, { error: "Too many signups from here. Try again in an hour." });
      const body = await readJson(req).catch(() => null);
      if (!body) return sendJson(res, 400, { error: "Please check the form and try again." });
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const businessName = String(body.businessName || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { error: "Enter a valid email address." });
      if (password.length < 8) return sendJson(res, 400, { error: "Password must be at least 8 characters." });
      if (businessName.length < 2) return sendJson(res, 400, { error: "Enter your business name." });
      if (db.prepare("SELECT id FROM sellers WHERE email = ?").get(email)) {
        return sendJson(res, 409, { error: "That email already has an account. Log in instead." });
      }
      const seller = { id: id(), email, businessName, sellerCode: makeSellerCode(db), plan: "free" };
      db.prepare("INSERT INTO sellers (id, email, password_hash, business_name, seller_code, plan, created_at) VALUES (?, ?, ?, ?, ?, 'free', ?)")
        .run(seller.id, email, hashPassword(password), businessName, seller.sellerCode, now());
      const csrfToken = startSession(res, seller.id);
      return sendJson(res, 201, { seller: sellerView(seller), csrfToken });
    }

    if (path === "/api/auth/login" && req.method === "POST") {
      if (rateLimited(`login:${ip}`, 20, 900_000)) return sendJson(res, 429, { error: "Too many login tries. Wait a few minutes." });
      const body = await readJson(req).catch(() => null);
      if (!body) return sendJson(res, 400, { error: "Please check the form and try again." });
      const email = String(body.email || "").trim().toLowerCase();
      const row = db.prepare("SELECT * FROM sellers WHERE email = ?").get(email);
      if (!row || !verifyPassword(String(body.password || ""), row.password_hash)) {
        return sendJson(res, 401, { error: "Email or password is not correct." });
      }
      const csrfToken = startSession(res, row.id);
      return sendJson(res, 200, { seller: sellerView({ id: row.id, email: row.email, businessName: row.business_name, sellerCode: row.seller_code, plan: row.plan }), csrfToken });
    }

    if (path === "/api/auth/logout" && req.method === "POST") {
      const session = sessionFromRequest(req);
      if (session) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(session.tokenHash);
      res.setHeader("Set-Cookie", `lr_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isProd ? "; Secure" : ""}`);
      return sendJson(res, 200, { ok: true });
    }

    if (path === "/api/me" && req.method === "GET") {
      const session = requireAuth(req, res);
      if (!session) return;
      return sendJson(res, 200, { seller: sellerView(session.seller), csrfToken: session.csrfToken });
    }

    if (path === "/api/leads" && req.method === "GET") {
      const session = requireAuth(req, res);
      if (!session) return;
      const rows = db.prepare("SELECT * FROM leads WHERE seller_id = ? ORDER BY score DESC, budget DESC, last_message_at DESC").all(session.seller.id);
      const leads = rows.map((r) => leadView(r, session.seller));
      const stats = {
        total: leads.length,
        hot: leads.filter((l) => l.band === "hot" && l.status === "new").length,
        waiting: leads.filter((l) => l.status === "new").length,
        contacted: leads.filter((l) => l.status === "contacted").length,
        potential: leads.filter((l) => l.status !== "done").reduce((s, l) => s + (l.budget || 0), 0),
      };
      return sendJson(res, 200, { leads, stats, seller: sellerView(session.seller) });
    }

    // Manual add: seller pastes an enquiry they already received elsewhere.
    if (path === "/api/leads/manual" && req.method === "POST") {
      const session = requireAuth(req, res, { csrf: true });
      if (!session) return;
      const body = await readJson(req).catch(() => null);
      const text = String(body?.text || "").trim();
      if (text.length < 8) return sendJson(res, 400, { error: "Paste the customer message first." });
      const parsed = parseEnquiry(text);
      const phone = normalizeCustomerPhone(parsed.phone) || `manual-${id().slice(0, 10)}`;
      const result = ingestMessage({ provider: "manual", fromPhone: phone, fromName: parsed.name, text: `${session.seller.sellerCode} ${text}` });
      return sendJson(res, 201, { ok: true, leadId: result.leadId });
    }

    const leadMatch = path.match(/^\/api\/leads\/([a-f0-9]+)(\/(reply|status))?$/);
    if (leadMatch) {
      const session = requireAuth(req, res, { csrf: req.method !== "GET" });
      if (!session) return;
      const row = db.prepare("SELECT * FROM leads WHERE id = ? AND seller_id = ?").get(leadMatch[1], session.seller.id);
      if (!row) return sendJson(res, 404, { error: "Lead not found." });

      if (req.method === "GET" && !leadMatch[2]) {
        const messages = db.prepare("SELECT direction, body, created_at FROM messages WHERE lead_id = ? ORDER BY created_at ASC").all(row.id);
        return sendJson(res, 200, { lead: leadView(row, session.seller), messages });
      }
      if (req.method === "POST" && leadMatch[3] === "status") {
        const body = await readJson(req).catch(() => ({}));
        const status = ["new", "contacted", "done"].includes(body.status) ? body.status : null;
        if (!status) return sendJson(res, 400, { error: "Unknown status." });
        db.prepare("UPDATE leads SET status = ? WHERE id = ?").run(status, row.id);
        return sendJson(res, 200, { ok: true, status });
      }
      if (req.method === "POST" && leadMatch[3] === "reply") {
        const body = await readJson(req).catch(() => ({}));
        const text = String(body.text || "").trim();
        if (!text) return sendJson(res, 400, { error: "Write the reply first." });
        if (text.length > 4096) return sendJson(res, 400, { error: "Reply is too long for WhatsApp." });
        try {
          const sent = await sendWhatsAppReply(row, text);
          db.prepare("INSERT INTO messages (id, lead_id, seller_id, direction, body, provider, provider_id, created_at) VALUES (?, ?, ?, 'out', ?, ?, ?, ?)")
            .run(id(), row.id, session.seller.id, text, sent.provider, sent.providerId, now());
          db.prepare("UPDATE leads SET status = 'contacted' WHERE id = ?").run(row.id);
          return sendJson(res, 200, { ok: true, provider: sent.provider });
        } catch (err) {
          return sendJson(res, err.code === "provider_not_configured" ? 503 : 502, { error: err.message });
        }
      }
    }

    if (path === "/api/settings" && req.method === "POST") {
      const session = requireAuth(req, res, { csrf: true });
      if (!session) return;
      const body = await readJson(req).catch(() => ({}));
      const businessName = String(body.businessName || "").trim();
      if (businessName.length < 2) return sendJson(res, 400, { error: "Enter your business name." });
      db.prepare("UPDATE sellers SET business_name = ? WHERE id = ?").run(businessName, session.seller.id);
      return sendJson(res, 200, { ok: true, seller: sellerView({ ...session.seller, businessName }) });
    }

    return sendJson(res, 404, { error: "Not found." });
  }

  async function handleTwilioWebhook(req, res) {
    const ip = req.socket.remoteAddress || "unknown";
    if (rateLimited(`twilio:${ip}`, 600, 60_000)) { res.writeHead(429); return res.end(); }
    const raw = (await readBody(req)).toString("utf8");
    const params = Object.fromEntries(new URLSearchParams(raw));
    if (!verifyTwilioSignature(req, params)) { res.writeHead(403); return res.end("bad signature"); }
    const result = ingestMessage({
      provider: "twilio",
      fromPhone: params.From || "",
      fromName: params.ProfileName || "",
      text: params.Body || "",
      providerId: params.MessageSid || "",
    });
    // A short TwiML acknowledgement so the customer knows it landed.
    const reply = result.routed
      ? `Thank you. Your message reached ${result.businessName}. They will reply here soon.`
      : "Hello. Please start your message with the seller code from the business link, for example LR-ABC123, so we can route you to the right seller.";
    const xml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${reply.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</Message></Response>`;
    res.writeHead(200, { "Content-Type": "text/xml; charset=utf-8" });
    res.end(xml);
  }

  async function handleMetaWebhook(req, res, url) {
    if (req.method === "GET") {
      const mode = url.searchParams.get("hub.mode");
      const token = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");
      if (mode === "subscribe" && config.meta.verifyToken && token === config.meta.verifyToken) {
        res.writeHead(200, { "Content-Type": "text/plain" });
        return res.end(challenge || "");
      }
      res.writeHead(403); return res.end();
    }
    const raw = await readBody(req);
    if (config.meta.appSecret) {
      const expected = "sha256=" + createHmac("sha256", config.meta.appSecret).update(raw).digest("hex");
      const given = String(req.headers["x-hub-signature-256"] || "");
      const a = Buffer.from(expected), b = Buffer.from(given);
      if (a.length !== b.length || !timingSafeEqual(a, b)) { res.writeHead(403); return res.end(); }
    }
    let payload;
    try { payload = JSON.parse(raw.toString("utf8")); } catch { res.writeHead(400); return res.end(); }
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        const contacts = value.contacts || [];
        for (const msg of value.messages || []) {
          if (msg.type !== "text") continue;
          const contact = contacts.find((c) => c.wa_id === msg.from);
          ingestMessage({
            provider: "meta",
            fromPhone: msg.from,
            fromName: contact?.profile?.name || "",
            text: msg.text?.body || "",
            providerId: msg.id || "",
          });
        }
      }
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  }

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "same-origin");
      if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
      if (url.pathname === "/webhooks/twilio" && req.method === "POST") return await handleTwilioWebhook(req, res);
      if (url.pathname === "/webhooks/meta") return await handleMetaWebhook(req, res, url);
      if (url.pathname === "/health") return sendJson(res, 200, { ok: true });

      // Static app, SPA fallback to index.html.
      let filePath = normalize(join(PUBLIC_DIR, url.pathname === "/" ? "index.html" : url.pathname));
      if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
      try {
        const data = await readFile(filePath);
        res.writeHead(200, { "Content-Type": MIME[extname(filePath)] || "application/octet-stream", "Cache-Control": extname(filePath) === ".html" ? "no-cache" : "public, max-age=3600" });
        return res.end(data);
      } catch {
        const data = await readFile(join(PUBLIC_DIR, "index.html"));
        res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-cache" });
        return res.end(data);
      }
    } catch (err) {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: "Something went wrong. Please try again." });
    }
  });

  return { server, db, config, ingestMessage };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 3000);
  const { server } = createApp();
  server.listen(port, () => console.log(`LeadRescue Live listening on ${port}`));
}
