// LeadRescue extraction engine.
// Transparent rule based parsing. No model, no server, nothing leaves the device.
// Every score comes with the exact reasons that produced it.

export const CITIES = [
  "Lagos", "Ikeja", "Lekki", "Ajah", "Surulere", "Yaba", "Ikorodu", "Badagry",
  "Abuja", "Wuse", "Garki", "Maitama", "Kubwa", "Lugbe",
  "Ibadan", "Bodija", "Ring Road", "Ogbomosho", "Oyo",
  "Kano", "Kaduna", "Port Harcourt", "Benin City", "Enugu", "Onitsha", "Awka",
  "Abeokuta", "Ilorin", "Jos", "Calabar", "Uyo", "Warri", "Asaba", "Owerri",
  "Akure", "Ado Ekiti", "Osogbo", "Ife", "Maiduguri", "Sokoto", "Minna",
  "Lokoja", "Makurdi", "Bauchi", "Gombe", "Yola", "Aba", "Umuahia", "Abakaliki",
];

const PRODUCTS = [
  // cars
  "Toyota Sienna", "Toyota Camry", "Toyota Corolla", "Toyota Highlander",
  "Mercedes Benz", "Mercedes-Benz", "Lexus RX", "Lexus ES", "Honda Accord",
  "Honda CR-V", "Nissan Altima", "Hyundai Elantra", "Kia Rio", "Range Rover",
  "Sienna", "Camry", "Corolla", "Highlander", "Benz", "Lexus", "Honda", "Toyota",
  // trackers and security
  "GPS tracker", "car tracker", "tracker", "CCTV camera", "CCTV", "dash cam",
  "Wi-Fi camera", "wifi camera", "security camera", "alarm system",
  // phones and gadgets
  "iPhone 15 Pro Max", "iPhone 15 Pro", "iPhone 15", "iPhone 14 Pro Max",
  "iPhone 14 Pro", "iPhone 14", "iPhone 13", "iPhone 12", "iPhone 11", "iPhone",
  "Samsung Galaxy", "Samsung", "Tecno", "Infinix", "laptop", "MacBook", "generator",
  "inverter", "solar panel", "fridge", "freezer", "washing machine", "air conditioner",
  // fashion and beauty
  "aso ebi", "ankara dress", "ankara", "lace fabric", "lace", "agbada", "kaftan",
  "sneakers", "shoes", "handbag", "bag", "wig", "human hair", "perfume",
  "skincare set", "body cream", "lipstick", "makeup kit", "wristwatch", "watch",
  "dress", "gown", "suit", "jersey", "hoodie",
  // food and services
  "cake", "small chops", "catering", "makeup service", "photo shoot", "event hall",
];

const URGENCY = [
  { re: /\b(urgent|urgently|asap|right now|immediately|emergency)\b/i, label: "Urgent", points: 22 },
  { re: /\b(today|this evening|tonight|this morning|this afternoon)\b/i, label: "Needs it today", points: 18 },
  { re: /\b(tomorrow|this weekend|saturday|sunday)\b/i, label: "Needs it tomorrow or this weekend", points: 12 },
  { re: /\b(this week|before friday|before weekend|next week)\b/i, label: "Needs it this week", points: 8 },
];

const SIGNALS = [
  { re: /\b(ready to pay|pay now|make payment|transfer (the )?money|send (my )?account|account number|how do i pay)\b/i, label: "Ready to pay", points: 24 },
  { re: /\b(come (and |to )?inspect|inspection|see it (first|today)|test drive|visit (your|the) (shop|office|yard))\b/i, label: "Wants inspection or a visit", points: 18 },
  { re: /\b(deliver|delivery|send it to|waybill|dispatch rider|how much is delivery)\b/i, label: "Asking about delivery", points: 12 },
  { re: /\b(still available|is it available|available\?|in stock|do you have)\b/i, label: "Checking availability", points: 8 },
  { re: /\b(last price|best price|discount|reduce|how much last|negotiable|can you do)\b/i, label: "Negotiating price", points: 8 },
  { re: /\b(price|how much|cost)\b/i, label: "Asking the price", points: 6 },
  { re: /\b(just checking|maybe later|next month|thinking about it|window shopping|no rush)\b/i, label: "Just browsing, no rush", points: -18 },
];

function cleanName(raw) {
  if (!raw) return "";
  const name = raw.trim().replace(/[.,!]+$/, "");
  const stop = ["interested", "here", "fine", "good", "looking", "calling", "asking", "the", "a", "in", "from", "at", "sorry"];
  if (!name || stop.includes(name.split(" ")[0].toLowerCase())) return "";
  return name.split(" ").slice(0, 3).map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
}

export function extractName(text) {
  const patterns = [
    /my name is ([A-Za-z][A-Za-z' -]{1,30})/i,
    /this is ([A-Za-z][A-Za-z' -]{1,30})/i,
    /i am ([A-Za-z][A-Za-z' -]{1,30})/i,
    /i'm ([A-Za-z][A-Za-z' -]{1,30})/i,
    /\bfrom ([A-Z][a-z]+(?: [A-Z][a-z]+)?)\b/,
    /[-–—]\s*([A-Z][a-z]+(?: [A-Z][a-z]+)?)\s*$/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const name = cleanName(m[1].split(/\b(and|from|in|at|i|my)\b/i)[0]);
      if (name) return name;
    }
  }
  return "";
}

export function extractPhone(text) {
  const m = text.replace(/[\s()-]/g, "").match(/(?:\+234|234|0)([789][01]\d{8})\b/);
  if (!m) return "";
  const d = "0" + m[1];
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
}

export function extractBudget(text) {
  const t = text.replace(/,/g, "");
  let m = t.match(/(?:₦|\bNGN\b|\bnaira\b|\bN(?=\d))\s?(\d+(?:\.\d+)?)\s*(m|million|k|thousand)?\b/i);
  if (!m) m = t.match(/\b(\d+(?:\.\d+)?)\s*(million|m|k|thousand)\b/i);
  if (!m) m = t.match(/budget (?:is |of )?(\d{4,})/i);
  if (!m) return 0;
  let value = parseFloat(m[1]);
  const unit = (m[2] || "").toLowerCase();
  if (unit === "m" || unit === "million") value *= 1_000_000;
  else if (unit === "k" || unit === "thousand") value *= 1_000;
  if (value < 1000) return 0; // a year or quantity, not money
  return Math.round(value);
}

const DISTRICTS = ["Ikeja", "Lekki", "Ajah", "Surulere", "Yaba", "Ikorodu", "Wuse", "Garki", "Maitama", "Kubwa", "Lugbe", "Bodija", "Ring Road"];

export function extractLocation(text) {
  const lower = " " + text.toLowerCase() + " ";
  const found = CITIES.filter(city => lower.includes(" " + city.toLowerCase()));
  if (!found.length) return "";
  // A district like Ikeja or Wuse tells the seller more than the wider city.
  const district = found.find(city => DISTRICTS.includes(city));
  if (district) return district;
  return found.sort((a, b) => b.length - a.length)[0];
}

export function extractProduct(text) {
  const lower = text.toLowerCase();
  let best = "";
  for (const p of PRODUCTS) {
    if (lower.includes(p.toLowerCase()) && p.length > best.length) best = p;
  }
  if (best) return best;
  const m = text.match(/(?:interested in|want to buy|looking for|need|price of|buy)\s+(?:the\s+|a\s+|an\s+)?([A-Za-z][A-Za-z0-9' -]{2,40})/i);
  if (m) return m[1].split(/\b(please|today|tomorrow|urgent|how|for my|in lagos|in abuja)\b/i)[0].trim().replace(/[?.!,]+$/, "");
  return "";
}

export function formatNaira(value) {
  if (!value) return "";
  return "₦" + value.toLocaleString("en-NG");
}

export function parseEnquiry(text, id) {
  const raw = String(text || "").trim();
  const name = extractName(raw);
  const phone = extractPhone(raw);
  const budget = extractBudget(raw);
  const location = extractLocation(raw);
  const product = extractProduct(raw);

  const reasons = [];
  let score = 0;
  const add = (points, label) => { score += points; reasons.push({ points, label }); };

  if (product) add(8, `Named what they want: ${product}`);
  if (budget) add(14, `Gave a budget: ${formatNaira(budget)}`);
  if (phone) add(12, "Left a phone number");
  if (location) add(6, `Gave a location: ${location}`);
  if (name) add(3, "Gave their name");

  let urgency = "";
  for (const u of URGENCY) {
    if (u.re.test(raw)) { urgency = u.label; add(u.points, u.label); break; }
  }
  for (const s of SIGNALS) {
    if (s.re.test(raw)) add(s.points, s.label);
  }
  if (raw.length > 140) add(4, "Wrote a detailed message");
  if (raw.length < 25) add(-8, "Very short message, little detail");

  score = Math.max(0, Math.min(100, score));
  const band = score >= 65 ? "hot" : score >= 40 ? "warm" : "cold";

  return {
    id: id || Math.random().toString(36).slice(2, 10),
    raw, name, phone, budget, location, product, urgency,
    score, band, reasons, status: "new", createdAt: Date.now(),
    source: "manual", messageCount: 1, lastMessageAt: Date.now(),
  };
}

export function splitEnquiries(text) {
  return String(text || "")
    .split(/\n\s*(?:-{3,}|={3,})\s*\n|\n\s*\n+/)
    .map(s => s.trim())
    .filter(s => s.length >= 8);
}

export function rankLeads(leads) {
  return [...leads].sort((a, b) => b.score - a.score || b.budget - a.budget || a.createdAt - b.createdAt);
}

// Hottest buyer not yet contacted, so the seller always answers in order.
export function nextLead(leads) {
  return rankLeads(leads).find(l => l.status === "new") || null;
}

// Nigerian number in international digits for wa.me, or "" if unusable.
export function normalizePhoneIntl(phone) {
  const d = String(phone || "").replace(/\D/g, "");
  if (/^234[789][01]\d{8}$/.test(d)) return d;
  if (/^0[789][01]\d{8}$/.test(d)) return "234" + d.slice(1);
  if (/^[789][01]\d{8}$/.test(d)) return "234" + d;
  return "";
}

// WhatsApp deep link with the ready reply prefilled, or null with no phone
// (caller falls back to copying the reply).
export function whatsappReplyLink(lead, business) {
  const intl = normalizePhoneIntl(lead && lead.phone);
  if (!intl) return null;
  return `https://wa.me/${intl}?text=${encodeURIComponent(buildReply(lead, business))}`;
}

export function buildReply(lead, business) {
  const biz = (business && business.name || "").trim();
  const first = lead.name ? lead.name.split(" ")[0] : "";
  const hello = first ? `Hello ${first},` : "Hello,";
  const thanks = biz ? `Thank you for messaging ${biz}.` : "Thank you for your message.";
  const item = lead.product ? `the ${lead.product}` : "what you asked about";
  const lines = [`${hello} ${thanks}`];

  if (lead.band === "hot") {
    lines.push(`Good news, ${item} is available. I can reserve it for you today so you do not miss it.`);
  } else if (lead.band === "warm") {
    lines.push(`Yes, ${item} is available. I can send you clear pictures and the full details now.`);
  } else {
    lines.push(`Yes, ${item} is available. I will send you the details and pictures.`);
  }
  if (lead.budget) lines.push(`Your budget of ${formatNaira(lead.budget)} works. I will confirm the exact total for you, no hidden charges.`);
  if (lead.location) lines.push(`We can arrange delivery to ${lead.location}, or you can pick up if that is easier.`);
  if (lead.urgency) lines.push("Since you need it soon, reply here and I will sort it out for you straight away.");
  else lines.push("Reply here when you are ready and I will take it from there.");
  if (!lead.phone) lines.push("Please share your phone number so I can reach you faster.");
  return lines.join("\n\n");
}

export function buildFollowUp(lead, business) {
  const first = lead.name ? lead.name.split(" ")[0] : "";
  const hello = first ? `Hello ${first},` : "Hello,";
  const item = lead.product ? `the ${lead.product}` : "the item you asked about";
  const lines = [
    `${hello} just checking in about ${item}.`,
    lead.band === "hot"
      ? "It is still available for now, but I cannot hold it for long without your confirmation."
      : "It is still available, and I can send more pictures if you want to see it better.",
    "Should I keep it aside for you, or would you like me to suggest another option within your budget?",
  ];
  return lines.join("\n\n");
}

export function summarise(leads) {
  return {
    total: leads.length,
    hot: leads.filter(l => l.band === "hot").length,
    warm: leads.filter(l => l.band === "warm").length,
    cold: leads.filter(l => l.band === "cold").length,
    contacted: leads.filter(l => l.status === "contacted").length,
    done: leads.filter(l => l.status === "done").length,
    potential: leads.filter(l => l.status !== "done").reduce((sum, l) => sum + (l.budget || 0), 0),
  };
}

export const DEMO_ENQUIRIES = [
  "Good afternoon, my name is Chinedu. I saw the 2013 Toyota Sienna on your page. Is it still available? My budget is ₦9.5m and I am in Kano. I want to come and inspect it tomorrow. My number is 0803 555 0142.",
  "Hello, please how much is your GPS tracker with installation? I need it urgent, my car was almost stolen last night. I am in Ikeja, Lagos. This is Aisha, 0705 555 0198. Ready to pay today.",
  "Hi, interested in the ankara dress. How much last? I am in Ibadan. My budget is 25k. Need it this weekend for a wedding please. - Funmi",
  "Good day, do you have iPhone 14 Pro 128GB? Price please. I can pay now if the price is good. I am in Bodija. Call me on 0812 555 0177, my name is Tunde.",
  "Hello, just checking the price of your lace fabric. Maybe later next month. No rush.",
  "Please I need CCTV camera for my shop in Abuja, Wuse area. Budget is ₦350,000. How much is delivery and installation? I need it this week. My name is Ibrahim, 0906 555 0110.",
];

// WhatsApp chat export import.
// Seller exports a chat once (WhatsApp: chat > Export chat > Without media),
// uploads the .txt file, and every buyer becomes one ranked lead.
// No copying message by message. Parsing stays on the device.

const WA_LINE = /^(?:\[(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}),?\s+([^\]]+)\]\s*|(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:[AaPp][Mm])?)\s*-\s*)([^:]{1,60}):\s?([\s\S]*)$/;
const WA_SYSTEM = /^(messages and calls are end-to-end encrypted|you created group|.* (joined|left|added|removed|changed the subject|changed this group's icon)|security code changed)/i;
const WA_SKIP_BODY = /^(\u200e?<?(media|image|video|audio|document|sticker|gif) omitted>?|this message was deleted|you deleted this message|\u200e?location:.*)$/i;
const BUYING_SIGNAL = /\b(price|how much|cost|available|in stock|buy|order|deliver|delivery|pay|payment|budget|inspect|last price|discount|need|want|interested|send|account number)\b|₦|\bnaira\b/i;

export function looksLikeWhatsAppExport(text) {
  const lines = String(text || "").split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return false;
  return lines.filter(l => WA_LINE.test(l.trim())).length >= 2;
}

export function parseWhatsAppExport(text, sellerName = "") {
  const seller = String(sellerName || "").trim().toLowerCase();
  const bySender = new Map();
  let current = null;
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.replace(/^\u200e/, "");
    const m = line.match(WA_LINE);
    if (m) {
      const sender = m[5].trim();
      const body = (m[6] || "").trim();
      current = null;
      if (WA_SYSTEM.test(sender) || WA_SYSTEM.test(body)) continue;
      if (seller && sender.toLowerCase() === seller) continue;
      if (WA_SKIP_BODY.test(body)) continue;
      if (!bySender.has(sender)) bySender.set(sender, []);
      bySender.get(sender).push(body);
      current = sender;
    } else if (current && line.trim() && !WA_SKIP_BODY.test(line.trim())) {
      const msgs = bySender.get(current);
      msgs[msgs.length - 1] += "\n" + line.trim();
    }
  }
  const buyers = [];
  for (const [sender, messages] of bySender) {
    const joined = messages.join(". ");
    // Skip pure greetings with no buying signal, they are not leads yet.
    if (!BUYING_SIGNAL.test(joined) && !extractProduct(joined)) continue;
    const isPhone = /^[+\d][\d\s()-]{6,}$/.test(sender);
    const intro = isPhone ? `My number is ${sender}. ` : `My name is ${sender}. `;
    buyers.push({ sender, messageCount: messages.length, text: intro + joined });
  }
  return buyers;
}

export const DEMO_WHATSAPP_EXPORT = [
  "16/12/2026, 08:02 - Messages and calls are end-to-end encrypted. No one outside of this chat can read them.",
  "16/12/2026, 08:05 - Chinedu: Good afternoon, I saw the 2013 Toyota Sienna on your page",
  "16/12/2026, 08:05 - Chinedu: Is it still available? My budget is ₦9.5m and I am in Kano",
  "16/12/2026, 08:06 - FusionGalaxyNG: Yes sir, it is available. When do you want to inspect?",
  "16/12/2026, 08:07 - Chinedu: Tomorrow please. My number is 0803 555 0142",
  "16/12/2026, 09:14 - Aisha: Hello, how much is your GPS tracker with installation?",
  "16/12/2026, 09:15 - Aisha: I need it urgent, I am in Ikeja, Lagos. Ready to pay today. 0705 555 0198",
  "16/12/2026, 10:40 - Funmi: Hi, interested in the ankara dress. How much last?",
  "16/12/2026, 10:41 - Funmi: I am in Ibadan, budget 25k, need it this weekend",
  "16/12/2026, 11:02 - Tunde: Good day, do you have iPhone 14 Pro? Price please, I can pay now. I am in Bodija, 0812 555 0177",
  "16/12/2026, 11:30 - Blessing: Hello good morning",
].join("\n");

// Live inbox.
// Real product flow: the seller connects their WhatsApp Business number once,
// and every new customer message arrives here on its own through the
// WhatsApp Business API webhook. No copying, no exporting chat by chat.
// This build has no API connection, so the app feeds DEMO_LIVE_MESSAGES
// through the same ingest path as a clearly labelled simulation.

export const DEMO_LIVE_MESSAGES = [
  { sender: "Blessing", text: "Hello good morning" },
  { sender: "Funmi", text: "Hi, interested in the ankara dress. How much last? I am in Ibadan, budget 25k, need it this weekend for a wedding." },
  { sender: "Chinedu", text: "Good afternoon, I saw the 2013 Toyota Sienna on your page. Is it still available?" },
  { sender: "Aisha", text: "Hello, how much is your GPS tracker with installation? I need it urgent, my car was almost stolen last night. I am in Ikeja, Lagos. Ready to pay today. 0705 555 0198" },
  { sender: "Chinedu", text: "My budget is ₦9.5m and I am in Kano. I want to come and inspect it tomorrow. My number is 0803 555 0142." },
  { sender: "Tunde", text: "Good day, do you have iPhone 14 Pro 128GB? Price please. I can pay now if the price is good. I am in Bodija. Call me on 0812 555 0177." },
  { sender: "Ibrahim", text: "Please I need CCTV camera for my shop in Abuja, Wuse area. Budget is ₦350,000. How much is delivery and installation? I need it this week. 0906 555 0110" },
  { sender: "Blessing", text: "Just checking the price of your lace fabric. Maybe later next month. No rush." },
];

function liveKey(sender, phone) {
  const intl = normalizePhoneIntl(phone);
  return intl || String(sender || "").trim().toLowerCase();
}

// One incoming customer message, the shape a WhatsApp Business API webhook
// delivers: who sent it and what they wrote. Messages from the same buyer
// merge into one lead and the rank updates as they say more. Pure greetings
// with no buying signal are ignored until the buyer actually asks for
// something. Returns { leads, action: "added"|"updated"|"skipped", lead }.
export function ingestLiveMessage(leads, event) {
  const sender = String((event && event.sender) || "").trim();
  const text = String((event && event.text) || "").trim();
  const at = (event && event.at) || Date.now();
  if (!sender || !text) return { leads, action: "skipped", lead: null };

  const phoneInText = extractPhone(text);
  const key = liveKey(sender, phoneInText);
  const existing = leads.find(l => l.source === "live" && liveKey(l.name, l.phone) === key)
    || leads.find(l => l.source === "live" && l.name && l.name.toLowerCase() === sender.toLowerCase());

  if (!existing && !BUYING_SIGNAL.test(text) && !extractProduct(text)) {
    return { leads, action: "skipped", lead: null };
  }

  const combined = existing ? `${existing.raw}\n${text}` : `My name is ${sender}. ${text}`;
  const parsed = parseEnquiry(combined, existing && existing.id);
  const lead = {
    ...parsed,
    name: parsed.name || sender,
    source: "live",
    status: existing ? existing.status : "new",
    createdAt: existing ? existing.createdAt : at,
    messageCount: (existing ? existing.messageCount || 1 : 0) + 1,
    lastMessageAt: at,
  };
  const next = existing
    ? leads.map(l => (l.id === existing.id ? lead : l))
    : [lead, ...leads];
  return { leads: next, action: existing ? "updated" : "added", lead };
}

// Connect WhatsApp wizard.
// The wizard walks the seller through the same steps a real connection
// takes, but this build has no backend, so it ends in a clearly labelled
// DEMO connection. A real connection needs a Meta WhatsApp Business API
// account, a registered business number, and a webhook server receiving
// messages. Nothing here talks to Meta or WhatsApp.

export const DEMO_CONNECT_CODE = "246810";

// Validate the wizard details. Nigerian numbers in 0803, +234 or 234 form.
export function validateConnectDetails(details) {
  const businessName = String((details && details.businessName) || "").trim();
  const rawNumber = String((details && details.whatsappNumber) || "").trim();
  const errors = {};
  if (businessName.length < 2) errors.businessName = "Enter your business name, buyers see it in replies.";
  const intl = normalizePhoneIntl(rawNumber);
  if (!intl) errors.whatsappNumber = "Enter a valid Nigerian WhatsApp number, like 0803 555 0142 or +234 803 555 0142.";
  return {
    ok: Object.keys(errors).length === 0,
    errors,
    businessName,
    whatsappNumber: intl ? "+" + intl : "",
  };
}

export function verifyDemoCode(code) {
  return String(code || "").replace(/\D/g, "") === DEMO_CONNECT_CODE;
}

// +2348035550142 -> +234 803 *** 0142, safe to show in Settings.
export function maskPhone(intl) {
  const d = String(intl || "").replace(/\D/g, "");
  if (d.length < 7) return d ? "***" : "";
  return `+${d.slice(0, 3)} ${d.slice(3, 6)} *** ${d.slice(-4)}`;
}
