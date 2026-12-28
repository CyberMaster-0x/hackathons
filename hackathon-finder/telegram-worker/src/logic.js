// Pure logic for Hackathon Finder Telegram alerts. No token, no network here,
// so every rule is unit tested in Node before the worker is deployed.

export const DEFAULT_PREFS = {
  country: "", keywords: [], cashOnly: true, minPrize: 0, withinDays: 30,
  soloOnly: false, reminders: [7, 3, 1], active: true,
};

// Compact pipe format, fits the 64 character Telegram start payload limit:
// Country_Name|keyword1,keyword2|cash|minPrize|withinDays|solo
export function encodePrefs(prefs) {
  const p = sanitizePrefs(prefs);
  const raw = [p.country.replace(/\s+/g, "_"), p.keywords.join(","),
    p.cashOnly ? 1 : 0, p.minPrize, p.withinDays, p.soloOnly ? 1 : 0].join("|");
  const b64 = typeof Buffer !== "undefined"
    ? Buffer.from(raw, "utf8").toString("base64url")
    : btoa(unescape(encodeURIComponent(raw))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return b64.slice(0, 64);
}

export function decodePrefs(payload) {
  if (!payload) return { ...DEFAULT_PREFS };
  let raw = "";
  try {
    raw = typeof Buffer !== "undefined"
      ? Buffer.from(payload, "base64url").toString("utf8")
      : decodeURIComponent(escape(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))));
  } catch { return { ...DEFAULT_PREFS }; }
  if (!raw.includes("|")) return { ...DEFAULT_PREFS };
  const [country, keywords, cash, min, days, solo] = raw.split("|");
  return sanitizePrefs({ country: (country || "").replace(/_/g, " "),
    keywords: keywords ? keywords.split(",") : [], cashOnly: cash !== "0",
    minPrize: Number(min) || 0, withinDays: Number(days) || 30, soloOnly: solo === "1" });
}

export function sanitizePrefs(p = {}) {
  return {
    country: String(p.country || "").slice(0, 40),
    keywords: (Array.isArray(p.keywords) ? p.keywords : String(p.keywords || "").split(","))
      .map(k => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 8),
    cashOnly: p.cashOnly !== false,
    minPrize: Math.max(0, Math.min(1000000, Number(p.minPrize) || 0)),
    withinDays: Math.max(1, Math.min(180, Number(p.withinDays) || 30)),
    soloOnly: !!p.soloOnly,
    reminders: [7, 3, 1],
    active: p.active !== false,
  };
}

// Parse a /prefs line like: /prefs country=Nigeria keywords=ai,voice cash=yes min=500 days=30 solo=yes
export function parsePrefsCommand(text, current = DEFAULT_PREFS) {
  const out = { ...sanitizePrefs(current) };
  for (const pair of String(text || "").split(/\s+/).slice(1)) {
    const [key, ...rest] = pair.split("=");
    const value = rest.join("=");
    if (!value) continue;
    if (key === "country") out.country = value.replace(/_/g, " ");
    if (key === "keywords") out.keywords = value.split(",");
    if (key === "cash") out.cashOnly = /^(yes|true|1)$/i.test(value);
    if (key === "min") out.minPrize = Number(value) || 0;
    if (key === "days") out.withinDays = Number(value) || 30;
    if (key === "solo") out.soloOnly = /^(yes|true|1)$/i.test(value);
  }
  return sanitizePrefs(out);
}

export function daysLeft(h, now = new Date()) {
  return Math.ceil((new Date(h.deadline) - now) / 86400000);
}

export function matchesPrefs(h, prefs, now = new Date()) {
  const p = sanitizePrefs(prefs);
  if (!p.active) return false;
  const d = daysLeft(h, now);
  if (d < 0 || d > p.withinDays) return false;
  if (p.cashOnly && !String(h.prizeType || "").startsWith("cash")) return false;
  if (p.minPrize && (Number(h.prize) || 0) < p.minPrize) return false;
  if (p.soloOnly && h.solo === false) return false;
  if (p.country) {
    if ((h.excludedCountries || []).some(c => c.toLowerCase() === p.country.toLowerCase())) return false;
    if (h.access === "in-person" && h.eventCountry && h.eventCountry.toLowerCase() !== p.country.toLowerCase()) return false;
  }
  if (p.keywords.length) {
    const hay = (h.name + " " + (h.organization || "") + " " + (h.themes || []).join(" ")).toLowerCase();
    if (!p.keywords.some(k => hay.includes(k))) return false;
  }
  return true;
}

export function reminderDue(h, prefs, now = new Date()) {
  const d = daysLeft(h, now);
  return sanitizePrefs(prefs).reminders.includes(d) ? d : null;
}

export function money(n, currency = "USD") {
  const sym = { USD: "$", INR: "\u20B9", EUR: "\u20AC", GBP: "\u00A3" }[currency] || "";
  return sym + Number(n || 0).toLocaleString("en-US") + " " + currency;
}

export function formatAlert(h, kind = "match", now = new Date()) {
  const head = kind === "reminder"
    ? "Deadline reminder: " + daysLeft(h, now) + " day(s) left"
    : "New hackathon match";
  return [
    head, "",
    h.name,
    money(h.prize, h.prizeCurrency) + " (" + h.prizeType + ")",
    "Closes: " + (h.deadlineLabel || h.deadline) + " · " + daysLeft(h, now) + " days left",
    "Source: " + ((h.sources || [h.source || "live"]).join(", ")),
    h.risk ? "Watch: " + h.risk : "",
    "",
    "Approve means you want to join. Nothing is registered for you. You still register on the official page.",
  ].filter(Boolean).join("\n");
}

// Inline buttons: approval gate in Telegram, same rule as the website.
export function alertKeyboard(h) {
  return { inline_keyboard: [[
    { text: "Approve, open official page", url: h.url },
    { text: "Skip", callback_data: "skip:" + String(h.id).slice(0, 50) },
  ], [
    { text: "Remind me", callback_data: "watch:" + String(h.id).slice(0, 50) },
  ]] };
}

export function prefsSummary(p) {
  const s = sanitizePrefs(p);
  return [
    "Country: " + (s.country || "Any country"),
    "Keywords: " + (s.keywords.join(", ") || "any"),
    "Cash only: " + (s.cashOnly ? "yes" : "no"),
    "Minimum prize: " + money(s.minPrize),
    "Closing within: " + s.withinDays + " days",
    "Solo friendly: " + (s.soloOnly ? "yes" : "no"),
    "Deadline reminders: 7, 3 and 1 day before",
    "Alerts: " + (s.active ? "on" : "off"),
  ].join("\n");
}
