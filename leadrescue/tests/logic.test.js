import test from "node:test";
import assert from "node:assert/strict";
import {
  parseEnquiry, splitEnquiries, rankLeads, buildReply, buildFollowUp,
  summarise, extractBudget, extractPhone, DEMO_ENQUIRIES,
  looksLikeWhatsAppExport, parseWhatsAppExport, DEMO_WHATSAPP_EXPORT,
  nextLead, normalizePhoneIntl, whatsappReplyLink,
} from "../logic.js";

test("car enquiry extracts buyer, product, budget, city, phone", () => {
  const lead = parseEnquiry(DEMO_ENQUIRIES[0], "a");
  assert.equal(lead.name, "Chinedu");
  assert.match(lead.product, /Sienna/);
  assert.equal(lead.budget, 9500000);
  assert.equal(lead.location, "Kano");
  assert.equal(lead.phone, "0803 555 0142");
  assert.equal(lead.band, "hot");
  assert.ok(lead.reasons.length >= 4);
});

test("urgent tracker enquiry ranks hot with urgency reason", () => {
  const lead = parseEnquiry(DEMO_ENQUIRIES[1], "b");
  assert.equal(lead.product, "GPS tracker");
  assert.equal(lead.location, "Ikeja");
  assert.equal(lead.urgency, "Urgent");
  assert.equal(lead.band, "hot");
});

test("budget formats: k, million, plain naira, year ignored", () => {
  assert.equal(extractBudget("my budget is 25k"), 25000);
  assert.equal(extractBudget("budget ₦9.5m"), 9500000);
  assert.equal(extractBudget("I have 2 million"), 2000000);
  assert.equal(extractBudget("budget is ₦350,000"), 350000);
  assert.equal(extractBudget("the 2013 model"), 0);
});

test("phone formats normalise Nigerian numbers", () => {
  assert.equal(extractPhone("call +234 803 555 0142"), "0803 555 0142");
  assert.equal(extractPhone("no number here"), "");
});

test("browsing message scores cold", () => {
  const lead = parseEnquiry(DEMO_ENQUIRIES[4], "e");
  assert.equal(lead.band, "cold");
});

test("splitEnquiries separates pasted blocks", () => {
  const parts = splitEnquiries(DEMO_ENQUIRIES.join("\n\n"));
  assert.equal(parts.length, DEMO_ENQUIRIES.length);
  const dashed = splitEnquiries("First long message here please\n---\nSecond long message here too");
  assert.equal(dashed.length, 2);
});

test("rankLeads puts hottest first", () => {
  const leads = DEMO_ENQUIRIES.map((t, i) => parseEnquiry(t, String(i)));
  const ranked = rankLeads(leads);
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].score >= ranked[i].score);
  assert.notEqual(ranked[ranked.length - 1].band, "hot");
});

test("reply is human, uses name product budget, no hype", () => {
  const lead = parseEnquiry(DEMO_ENQUIRIES[0], "a");
  const reply = buildReply(lead, { name: "FusionGalaxyNG" });
  assert.match(reply, /Hello Chinedu/);
  assert.match(reply, /Sienna/);
  assert.match(reply, /₦9,500,000/);
  assert.match(reply, /Kano/);
  assert.doesNotMatch(reply, /seamless|unlock|elevate/i);
});

test("follow up asks a clear next step", () => {
  const lead = parseEnquiry(DEMO_ENQUIRIES[2], "c");
  assert.match(buildFollowUp(lead, {}), /keep it aside/);
});

test("summary counts bands and potential value", () => {
  const leads = DEMO_ENQUIRIES.map((t, i) => parseEnquiry(t, String(i)));
  const s = summarise(leads);
  assert.equal(s.total, 6);
  assert.equal(s.hot + s.warm + s.cold, 6);
  assert.ok(s.potential > 9000000);
});

test("score always carries transparent reasons and stays in range", () => {
  for (const t of DEMO_ENQUIRIES) {
    const lead = parseEnquiry(t);
    assert.ok(lead.score >= 0 && lead.score <= 100);
    assert.ok(lead.reasons.every(r => r.label && typeof r.points === "number"));
  }
});

test("whatsapp export groups buyers, skips seller and greetings", () => {
  assert.equal(looksLikeWhatsAppExport(DEMO_WHATSAPP_EXPORT), true);
  const buyers = parseWhatsAppExport(DEMO_WHATSAPP_EXPORT, "FusionGalaxyNG");
  assert.deepEqual(buyers.map(b => b.sender), ["Chinedu", "Aisha", "Funmi", "Tunde"]);
  const chinedu = parseEnquiry(buyers[0].text);
  assert.equal(chinedu.name, "Chinedu");
  assert.equal(chinedu.budget, 9500000);
  assert.equal(chinedu.phone, "0803 555 0142");
  assert.equal(chinedu.band, "hot");
});

test("whatsapp iOS bracket format and phone sender", () => {
  const text = "[16/12/2026, 09:14:22] +234 705 555 0198: How much is the GPS tracker?\n[16/12/2026, 09:15:01] +234 705 555 0198: I need it urgent in Ikeja, ready to pay";
  const buyers = parseWhatsAppExport(text, "FusionGalaxyNG");
  assert.equal(buyers.length, 1);
  const lead = parseEnquiry(buyers[0].text);
  assert.equal(lead.phone, "0705 555 0198");
  assert.equal(lead.product, "GPS tracker");
});

test("reply next picks hottest uncontacted, then next moves up", () => {
  const leads = DEMO_ENQUIRIES.map((text, i) => ({ ...parseEnquiry(text, String(i)), status: "new", createdAt: i }));
  const first = nextLead(leads);
  assert.equal(first.score, Math.max(...leads.map(l => l.score)));
  first.status = "contacted";
  const second = nextLead(leads);
  assert.notEqual(second.id, first.id);
  assert.ok(second.score <= first.score);
  leads.forEach(l => { l.status = "contacted"; });
  assert.equal(nextLead(leads), null);
});

test("nigerian phone normalises for wa.me, junk returns empty", () => {
  assert.equal(normalizePhoneIntl("0803 555 0142"), "2348035550142");
  assert.equal(normalizePhoneIntl("+234 705 555 0198"), "2347055550198");
  assert.equal(normalizePhoneIntl("2347055550198"), "2347055550198");
  assert.equal(normalizePhoneIntl(""), "");
  assert.equal(normalizePhoneIntl("12345"), "");
});

test("whatsapp reply link prefills reply, null without phone", () => {
  const lead = parseEnquiry(DEMO_ENQUIRIES[0], "a");
  const link = whatsappReplyLink(lead, { name: "FusionGalaxyNG" });
  assert.ok(link.startsWith("https://wa.me/2348035550142?text="));
  assert.match(decodeURIComponent(link.split("text=")[1]), /Hello Chinedu/);
  const noPhone = parseEnquiry(DEMO_ENQUIRIES[4], "b");
  assert.equal(noPhone.phone, "");
  assert.equal(whatsappReplyLink(noPhone, { name: "FusionGalaxyNG" }), null);
});
