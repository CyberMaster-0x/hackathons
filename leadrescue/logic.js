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
