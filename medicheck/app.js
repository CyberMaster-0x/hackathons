"use strict";
/* MediCheck: SLAY HACKS demo. Built by Joseph Olaniyi.
   Demo registry only: sample data, not a live NAFDAC database. No diagnosis.
   Vanilla JS, no external dependencies, works offline. */

/* ---------------- Demo data (sample data, clearly labelled in the UI) ----------------
   Registration numbers use a DEMO-04-xxxx pattern to mirror the style printed
   beside the NAFDAC logo without claiming to be real registration numbers. */
var REGISTRY = [
  { name: "Paracare Paracetamol 500mg", keywords: ["paracare", "paracetamol"], batch: "PCM-24081", reg: "DEMO-04-8821", maker: "DemoPharm Ltd, Lagos", pack: "20 tablets", price: "₦600 to ₦900" },
  { name: "Paracare Paracetamol 500mg", keywords: ["paracare", "paracetamol"], batch: "PCM-23110", reg: "DEMO-04-8821", maker: "DemoPharm Ltd, Lagos", pack: "20 tablets", price: "₦600 to ₦900" },
  { name: "AmoxiCare Amoxicillin 500mg", keywords: ["amoxicare", "amoxicillin"], batch: "AMX-11807", reg: "DEMO-04-4410", maker: "DemoPharm Ltd, Lagos", pack: "21 capsules", price: "₦2,500 to ₦3,800" },
  { name: "Malaclear Artemether Lumefantrine 20/120mg", keywords: ["malaclear", "artemether", "lumefantrine"], batch: "MAL-30922", reg: "DEMO-04-7305", maker: "ClearHealth Ltd, Ibadan", pack: "24 tablets", price: "₦1,800 to ₦2,600" },
  { name: "Malaclear Artemether Lumefantrine 20/120mg", keywords: ["malaclear", "artemether", "lumefantrine"], batch: "MAL-31045", reg: "DEMO-04-7305", maker: "ClearHealth Ltd, Ibadan", pack: "24 tablets", price: "₦1,800 to ₦2,600" },
  { name: "Vitacare Vitamin C 1000mg", keywords: ["vitacare", "vitamin c"], batch: "VTC-55210", reg: "DEMO-04-1198", maker: "ClearHealth Ltd, Ibadan", pack: "20 effervescent tablets", price: "₦3,000 to ₦4,500" },
  { name: "Metrocare Metronidazole 400mg", keywords: ["metrocare", "metronidazole"], batch: "MET-77412", reg: "DEMO-04-2214", maker: "DemoPharm Ltd, Lagos", pack: "21 tablets", price: "₦900 to ₦1,400" },
  { name: "Oralcare ORS + Zinc", keywords: ["oralcare", "ors", "zinc"], batch: "ORS-66018", reg: "DEMO-04-0937", maker: "ClearHealth Ltd, Ibadan", pack: "4 sachets + 10 zinc tablets", price: "₦700 to ₦1,100" },
  { name: "Presscare Amlodipine 10mg", keywords: ["presscare", "amlodipine"], batch: "AML-40291", reg: "DEMO-04-5560", maker: "DemoPharm Ltd, Lagos", pack: "30 tablets", price: "₦1,500 to ₦2,200" },
  { name: "Omecare Omeprazole 20mg", keywords: ["omecare", "omeprazole"], batch: "OME-81533", reg: "DEMO-04-6642", maker: "ClearHealth Ltd, Ibadan", pack: "14 capsules", price: "₦1,200 to ₦1,900" }
];

var RECALLS = [
  { name: "Malaclear Artemether Lumefantrine 20/120mg", batch: "MAL-30922", reg: "DEMO-04-7305", date: "12 Nov 2026", severity: "High", reason: "Tablets in this batch failed strength testing. Do not use. Return to the pharmacy for a replacement." },
  { name: "AmoxiCare Amoxicillin 500mg", batch: "AMX-09931", reg: "DEMO-04-4410", date: "28 Oct 2026", severity: "High", reason: "Seal defect found on some packs. Risk of contamination. Do not use packs with a broken seal." },
  { name: "Vitacare Vitamin C 1000mg", batch: "VTC-41002", reg: "DEMO-04-1198", date: "03 Oct 2026", severity: "Medium", reason: "Wrong expiry date printed on the carton. The true expiry is earlier than printed." },
  { name: "Metrocare Metronidazole 400mg", batch: "MET-70019", reg: "DEMO-04-2214", date: "18 Sep 2026", severity: "Medium", reason: "Cartons from this batch were found with copied packaging in two states. Verify before use." }
];

/* Demo directory of sellers. Licence numbers are sample DEMO-PCN numbers. */
var PHARMACIES = [
  { name: "CityCare Pharmacy", area: "Bodija", city: "Ibadan", licence: "DEMO-PCN-OY-1042", pharmacist: "Registered pharmacist on duty (demo)", status: "verified", updated: "18 Dec 2026", source: "Demo pharmacy directory sample", since: "Licence current to Dec 2027 (demo)" },
  { name: "Sunrise Pharmacy", area: "Ikeja", city: "Lagos", licence: "DEMO-PCN-LA-2210", pharmacist: "Registered pharmacist on duty (demo)", status: "verified", updated: "09 Dec 2026", source: "Demo pharmacy directory sample", since: "Licence current to Jun 2027 (demo)" },
  { name: "Wuse Community Pharmacy", area: "Wuse Zone 4", city: "Abuja", licence: "DEMO-PCN-FC-0873", pharmacist: "Registered pharmacist on duty (demo)", status: "verified", updated: "27 Nov 2026", source: "Demo pharmacy directory sample", since: "Licence current to Mar 2027 (demo)" },
  { name: "Sabon Gari Chemist", area: "Sabon Gari", city: "Kano", licence: "DEMO-PCN-KN-3315", pharmacist: "Pharmacist cover not confirmed (demo)", status: "unverified", updated: "02 Dec 2026", source: "Demo pharmacy directory sample", since: "Licence renewal overdue in this demo record" },
  { name: "Mile 1 Drug Store", area: "Mile 1, Diobu", city: "Port Harcourt", licence: "DEMO-PCN-RV-1190", pharmacist: "No pharmacist recorded (demo)", status: "unverified", updated: "14 Nov 2026", source: "Demo pharmacy directory sample", since: "Premises record incomplete in this demo" }
];

var EXAMPLES = {
  genuine:  { name: "Paracare Paracetamol 500mg", batch: "PCM-24081", expiry: "2027-08", reg: "DEMO-04-8821", seller: "CityCare Pharmacy, Ibadan" },
  expiring: { name: "Omecare Omeprazole 20mg", batch: "OME-81533", expiry: "2027-02", reg: "DEMO-04-6642", seller: "Sunrise Pharmacy, Lagos" },
  expired:  { name: "Paracare Paracetamol 500mg", batch: "PCM-23110", expiry: "2025-03", reg: "DEMO-04-8821", seller: "CityCare Pharmacy, Ibadan" },
  fake:     { name: "Paracare Paracetamol 500mg", batch: "PCM-99999", expiry: "2028-01", reg: "DEMO-99-0000", seller: "Roadside stall, Dugbe, no receipt" },
  recalled: { name: "Malaclear Artemether Lumefantrine 20/120mg", batch: "MAL-30922", expiry: "2027-06", reg: "DEMO-04-7305", seller: "CityCare Pharmacy, Ibadan" }
};

/* Unique pack code prototype. These codes are simulated for the demo.
   They were not issued by a manufacturer or by NAFDAC. In a production
   system each code would be issued by the manufacturer, printed under a
   scratch panel or inside a QR code, and checked on a secure server so a
   copied code warns wherever it is reused. In this demo, duplicate
   memory is local to the current browser only, so the same code checked
   on another phone would not be detected here. */
var UNIQUE_CODES = [
  { code: "MC-7K4P-9X2Q", name: "Paracare Paracetamol 500mg", batch: "PCM-24081", reg: "DEMO-04-8821", maker: "DemoPharm Ltd, Lagos", seededChecks: 0, firstChecked: "" },
  { code: "MC-3R8T-1B6N", name: "Paracare Paracetamol 500mg", batch: "PCM-24081", reg: "DEMO-04-8821", maker: "DemoPharm Ltd, Lagos", seededChecks: 2, firstChecked: "first checked in this demo story at Dugbe, Ibadan" },
  { code: "MC-5W9E-4A7D", name: "Malaclear Artemether Lumefantrine 20/120mg", batch: "MAL-31045", reg: "DEMO-04-7305", maker: "ClearHealth Ltd, Ibadan", seededChecks: 0, firstChecked: "" }
];
var UNIQUE_CODE_EXAMPLES = { valid: "MC-7K4P-9X2Q", duplicate: "MC-3R8T-1B6N", invalid: "MC-9ZZZ-9999" };

/* Sample earlier reports used by the report pattern analysis. Demo data.
   The repeated batch, seller and location are deliberate, so the pattern
   warning can be shown without typing a long history first. */
var DEMO_REPORT_POOL = [
  { ref: "MC-2026-1431", name: "Paracare Paracetamol 500mg", batch: "PCM-99999", seller: "Roadside stall, Dugbe, Ibadan, no receipt", place: "Dugbe, Ibadan", category: "Batch or registration does not match", details: "Batch unknown, seal looked copied and price was far below normal." },
  { ref: "MC-2026-1429", name: "Paracare Paracetamol 500mg", batch: "PCM-99999", seller: "Roadside stall, Dugbe, Ibadan", place: "Dugbe, Ibadan", category: "Packaging looks copied or poor quality", details: "Spelling on the carton looked wrong and the seal was loose." },
  { ref: "MC-2026-1424", name: "Paracare Paracetamol 500mg", batch: "PCM-99999", seller: "Market stall, Mokola, Ibadan", place: "Mokola, Ibadan", category: "Same pack scanned many times", details: "Same batch details seen again at a different stall." },
  { ref: "MC-2026-1428", name: "Malaclear Artemether Lumefantrine 20/120mg", batch: "MAL-30922", seller: "CityCare Pharmacy, Ibadan", place: "Bodija, Ibadan", category: "Recalled batch", details: "Recalled batch still on the shelf." },
  { ref: "MC-2026-1419", name: "AmoxiCare Amoxicillin 500mg", batch: "AMX-09931", seller: "Sunrise Pharmacy, Lagos", place: "Ikeja, Lagos", category: "Recalled batch", details: "Broken seal on a recalled batch." },
  { ref: "MC-2026-1407", name: "Vitacare Vitamin C 1000mg", batch: "VTC-41002", seller: "Sabon Gari Chemist, Kano", place: "Sabon Gari, Kano", category: "Expired but still being sold", details: "Expiry date looked altered." },
  { ref: "MC-2026-1401", name: "Vitacare Vitamin C 1000mg", batch: "VTC-41002", seller: "Sabon Gari Chemist, Kano", place: "Sabon Gari, Kano", category: "Expired but still being sold", details: "Second report of the same expired batch at the same seller." },
  { ref: "MC-2026-1396", name: "Presscare Amlodipine 10mg", batch: "AML-00000", seller: "Mile 1 Drug Store, Port Harcourt", place: "Mile 1, Port Harcourt", category: "Packaging looks copied or poor quality", details: "Carton colour and print quality looked copied." }
];
var PATTERN_EXAMPLE_REPORT = {
  name: "Paracare Paracetamol 500mg", batch: "PCM-99999",
  seller: "Roadside stall, Dugbe, Ibadan, no receipt",
  category: "Batch or registration does not match",
  details: "Seal looked copied, spelling looked wrong and the price was far below normal at Dugbe in Ibadan."
};

/* Aggregate regulator figures. Demo sample data, scaled by the range selector. */
var DASHBOARD = {
  baseDays: 30,
  scans: { green: 18420, amber: 3915, red: 2274 },
  reportsByCategory: [
    { label: "Batch / registration mismatch", count: 486 },
    { label: "Expired but still sold", count: 352 },
    { label: "Copied or poor packaging", count: 274 },
    { label: "Recalled batch found", count: 141 },
    { label: "Same pack scanned many times", count: 118 },
    { label: "Other concern", count: 63 }
  ],
  hotspots: [
    { place: "Ibadan, Dugbe / Mokola area", risk: 82, reports: 214 },
    { place: "Lagos, Idumota / Lagos Island", risk: 76, reports: 198 },
    { place: "Kano, Sabon Gari market area", risk: 68, reports: 156 },
    { place: "Port Harcourt, Mile 1, Diobu", risk: 61, reports: 121 },
    { place: "Abuja, Wuse / Utako area", risk: 44, reports: 87 }
  ],
  duplicateCodeAttempts: [
    { code: "MC-3R8T-1B6N", product: "Paracare Paracetamol 500mg", place: "Dugbe, Ibadan", attempts: 4, status: "Under review" },
    { code: "MC-5W9E-4A7D", product: "Malaclear Artemether Lumefantrine 20/120mg", place: "Idumota, Lagos", attempts: 2, status: "Pending" }
  ],
  auditTrail: [
    { at: "24 Dec 2026, 09:12", actor: "Demo reviewer", action: "Escalated recalled batch case MC-2026-1428 for seller inspection." },
    { at: "24 Dec 2026, 08:40", actor: "Demo reviewer", action: "Marked duplicate code MC-3R8T-1B6N for human review." },
    { at: "23 Dec 2026, 16:05", actor: "Demo reviewer", action: "Contacted seller about expired batch case MC-2026-1407." }
  ],
  recentReports: [
    { ref: "MC-2026-1431", name: "Paracare Paracetamol 500mg", batch: "PCM-99999", place: "Dugbe, Ibadan", category: "Batch / registration mismatch", status: "Under review" },
    { ref: "MC-2026-1428", name: "Malaclear Artemether Lumefantrine", batch: "MAL-30922", place: "Bodija, Ibadan", category: "Recalled batch found", status: "Escalated" },
    { ref: "MC-2026-1419", name: "AmoxiCare Amoxicillin 500mg", batch: "AMX-09931", place: "Ikeja, Lagos", category: "Recalled batch found", status: "Under review" },
    { ref: "MC-2026-1407", name: "Vitacare Vitamin C 1000mg", batch: "VTC-41002", place: "Sabon Gari, Kano", category: "Expired but still sold", status: "Resolved" },
    { ref: "MC-2026-1396", name: "Presscare Amlodipine 10mg", batch: "AML-00000", place: "Mile 1, Port Harcourt", category: "Copied or poor packaging", status: "Under review" }
  ]
};

function norm(s) { return String(s || "").trim().toUpperCase().replace(/\s+/g, " "); }

function findRegistry(name, batch, reg) {
  var n = norm(name), b = norm(batch), r = norm(reg);
  var byBatch = null, byReg = null, byName = null, exact = null;
  REGISTRY.forEach(function (e) {
    if (norm(e.batch) === b && !byBatch) byBatch = e;
    if (norm(e.reg) === r && !byReg) byReg = e;
    if (norm(e.batch) === b && norm(e.reg) === r) exact = e;
    if (!byName && e.keywords.some(function (k) { return n.indexOf(norm(k)) !== -1; })) byName = e;
  });
  return { byBatch: byBatch, byReg: byReg, byName: byName, exact: exact };
}

function findPharmacy(seller) {
  var s = norm(seller);
  if (!s) return null;
  return PHARMACIES.filter(function (p) { return s.indexOf(norm(p.name)) !== -1; })[0] || null;
}

/* Pharmacy / seller verification. Pure function so it can be tested.
   Strict matching: name, licence and city must ALL be supplied and must
   all match the same directory record. Missing any one of them can never
   return verified. Licence only, name only and city only are not verified. */
function verifyPharmacy(name, licence, city) {
  var n = norm(name), l = norm(licence), c = norm(city);
  var byName = n ? (PHARMACIES.filter(function (p) {
    return norm(p.name).indexOf(n) !== -1 || n.indexOf(norm(p.name)) !== -1;
  })[0] || null) : null;
  var byLicence = l ? (PHARMACIES.filter(function (p) { return norm(p.licence) === l; })[0] || null) : null;
  var match = byName || byLicence;
  var licenceMismatch = !!(n && l && byName && norm(byName.licence) !== l);
  var nameMismatch = !!(n && l && !byName && byLicence);
  var cityMismatch = !!(c && match && norm(match.city) !== c);
  var steps = [];
  var licenceFormatOk = /^DEMO-PCN-[A-Z]{2}-\d{4}$/.test(l);
  steps.push({
    label: "Licence number format",
    status: l ? (licenceFormatOk ? "pass" : "warn") : "warn",
    text: l ? (licenceFormatOk ? "The licence number follows the expected pattern." : "That licence number does not follow the expected pattern. Ask the seller to show the licence on the wall.")
            : "No licence number given, so the licence was not independently confirmed. A registered pharmacy should display its licence where customers can see it."
  });
  steps.push({
    label: "Name and licence belong to the same record",
    status: licenceMismatch || nameMismatch ? "fail" : (match && l ? "pass" : "warn"),
    text: licenceMismatch
      ? "Mismatch: licence " + l + " does not belong to " + byName.name + ". The directory licence for " + byName.name + " is " + byName.licence + (byLicence ? ", and " + l + " belongs to " + byLicence.name + " in " + byLicence.city : "") + ". Do not treat this seller as verified."
      : nameMismatch
        ? "Mismatch: licence " + l + " belongs to " + byLicence.name + ", not to the seller name entered. Do not treat this seller as verified."
        : match && l
          ? "The name and licence number match the same demo directory record: " + match.name + ", licence " + match.licence + "."
          : match
            ? match.name + " was found in the demo directory, but no licence number was supplied, so the licence was not independently confirmed."
            : "No directory record matches the details entered."
  });
  steps.push({
    label: "Premises in the demo directory",
    status: match ? "pass" : "fail",
    text: match ? match.name + ", " + match.area + ", " + match.city + " is in the demo directory."
                : "This seller is not in the demo directory. That does not prove it is illegal, but MediCheck cannot verify it."
  });
  steps.push({
    label: "Licence status",
    status: match && match.status === "verified" && !licenceMismatch && !nameMismatch ? "pass" : "fail",
    text: match ? match.since + "." : "No licence status to check because the seller was not found."
  });
  steps.push({
    label: "Pharmacist on duty",
    status: match && match.status === "verified" && !licenceMismatch && !nameMismatch ? "pass" : "warn",
    text: match ? match.pharmacist + "." : "Ask whether a registered pharmacist is on duty before you buy prescription medicine."
  });
  if (c && match) {
    steps.push({
      label: "Location matches the record",
      status: cityMismatch ? "fail" : "pass",
      text: cityMismatch ? "Mismatch: you selected " + city + ", but the directory record for " + match.name + " is in " + match.city + ". A different city means this is not verified as that record. Check you have the right branch and licence."
                         : "The city matches the directory record."
    });
  }
  var missing = [];
  if (!n) missing.push("pharmacy name");
  if (!l) missing.push("licence number");
  if (!c) missing.push("city");
  if (missing.length) {
    steps.unshift({ label: "All details supplied", status: "fail",
      text: "Missing " + missing.join(", ") + ". Verified status requires the pharmacy name, licence number and city to all be supplied and to match the same directory record." });
  }
  var verified = !!(n && l && c && match && match.status === "verified" && licenceFormatOk &&
    !licenceMismatch && !nameMismatch && !cityMismatch &&
    byName === match && norm(match.licence) === l && norm(match.city) === c);
  var mismatch = licenceMismatch || nameMismatch || cityMismatch;
  return {
    status: verified ? "verified" : (match ? "unverified" : "not-found"),
    title: verified ? "Verified seller (demo directory)"
      : mismatch ? "Seller details do not match: not verified"
      : (match ? "Seller found, but not fully verified" : "Seller not verified"),
    summary: verified
      ? "The name, licence number and city all match the same verified record in the demo directory. Still keep your receipt and check the pack."
      : mismatch
        ? "The name, licence number or city do not agree with one directory record, so MediCheck cannot verify this seller. Ask to see the licence on the wall and prefer a registered pharmacy."
        : missing.length
          ? "Not fully verified. Missing " + missing.join(", ") + ". Verified status requires the pharmacy name, licence number and city to all be supplied and to match the same record. Ask to see the licence before you buy."
          : "MediCheck cannot confirm this seller is registered. Prefer a registered pharmacy, ask for a receipt, and check the pack carefully.",
    pharmacy: match, steps: steps
  };
}

/* Core check. `priorScans` = how many times this batch+reg was checked before.
   `today` is injectable so the logic can be tested in Node. */
function checkPack(input, priorScans, today) {
  today = today || new Date();
  priorScans = priorScans || 0;
  var reasons = [];
  var level = 0; // 0 green, 1 amber, 2 red
  function add(status, text) {
    reasons.push({ status: status, text: text });
    if (status === "warn") level = Math.max(level, 1);
    if (status === "fail") level = Math.max(level, 2);
  }

  var recall = RECALLS.filter(function (x) { return norm(x.batch) === norm(input.batch); })[0];
  if (recall) {
    add("fail", "Recalled batch: " + recall.name + " batch " + recall.batch + " was recalled on " + recall.date + " (" + recall.severity.toLowerCase() + " severity). " + recall.reason);
  } else {
    add("pass", "Not on the recall list in this demo registry.");
  }

  var m = /^(\d{4})-(\d{2})$/.exec(String(input.expiry || ""));
  if (!m) {
    add("warn", "Expiry date could not be read. Check the month and year printed on the pack.");
  } else {
    var end = new Date(Number(m[1]), Number(m[2]), 0, 23, 59, 59);
    var days = Math.floor((end - today) / 86400000);
    if (days < 0) add("fail", "Expired: this pack expired at the end of " + input.expiry + ". Do not use expired medicine.");
    else if (days <= 90) add("warn", "Expiring soon: only about " + days + " days left. Confirm you will finish it before the end of " + input.expiry + ".");
    else add("pass", "In date: expiry " + input.expiry + " is more than 90 days away.");
  }

  var found = findRegistry(input.name, input.batch, input.reg);
  if (found.exact) {
    add("pass", "Batch and registration number belong together for " + found.exact.name + " (" + found.exact.maker + ", " + found.exact.pack + "). Typical demo price " + found.exact.price + ". A price far below that is another warning sign.");
  } else if (found.byBatch || found.byReg) {
    add("fail", "Registry mismatch: the batch and registration number do not belong to the same product in the demo registry. That is a serious warning sign, but on its own it is not proof the pack is counterfeit.");
  } else if (found.byName) {
    add("fail", "Unknown batch: " + norm(input.batch) + " is not a known batch for " + found.byName.name + ", and registration " + norm(input.reg) + " is not recognised. This is a registry mismatch, not proof on its own that the pack is counterfeit.");
  } else {
    add("warn", "Not in the demo registry: MediCheck cannot confirm this medicine, batch or registration number. Verify with a pharmacist before use.");
  }
  if (found.byBatch && !found.byBatch.keywords.some(function (k) { return norm(input.name).indexOf(norm(k)) !== -1; })) {
    add("fail", "Name mismatch: the name you entered does not match the product this batch belongs to (" + found.byBatch.name + ").");
  }

  if (priorScans >= 3) {
    add("fail", "Duplicate scan warning: this exact batch and registration have already been checked " + priorScans + " times on this device. Repeated checks in this browser can mean the same pack was checked again, or copied details are being reused. This demo only remembers checks in this browser, so checks on another phone are not detected here.");
  } else if (priorScans >= 1) {
    add("warn", "Duplicate scan warning: this exact pack was already checked " + priorScans + (priorScans === 1 ? " time" : " times") + " on this device. If this is a different physical pack with the same details, treat it as suspicious. This demo only remembers checks in this browser, so checks on another phone are not detected here.");
  } else {
    add("pass", "First time this exact pack has been checked in this browser. This demo does not detect checks made on another phone.");
  }

  var seller = norm(input.seller);
  var pharmacy = findPharmacy(input.seller);
  if (!seller) {
    add("warn", "No seller recorded. Buying from a registered pharmacy, and keeping your receipt, makes reporting and returns possible.");
  } else if (pharmacy && pharmacy.status === "verified") {
    add("pass", "Verified seller (demo directory): " + pharmacy.name + ", " + pharmacy.area + ", " + pharmacy.city + " · licence " + pharmacy.licence + ". Keep your receipt with the pack.");
  } else if (pharmacy) {
    add("warn", "Seller found but not verified: " + pharmacy.name + ", " + pharmacy.city + " is in the demo directory with an incomplete or overdue record. Ask to see the current licence.");
  } else if (/(ROADSIDE|HAWKER|STREET|STALL|NO RECEIPT|WHATSAPP|INSTAGRAM|ONLINE)/.test(seller)) {
    add("warn", "Seller risk: \"" + input.seller + "\" does not sound like a registered pharmacy. Ask for a receipt and the pharmacist's licence, or buy elsewhere.");
  } else if (/(PHARMACY|CHEMIST|HOSPITAL|CLINIC)/.test(seller)) {
    add("warn", "Seller recorded as \"" + input.seller + "\", but it is not in the demo verified directory. Use the pharmacy check below, and ask to see the licence.");
  } else {
    add("warn", "Seller recorded as \"" + input.seller + "\". MediCheck cannot confirm this seller is registered.");
  }

  var verdict = ["green", "amber", "red"][level];
  var titles = {
    green: "Green: registry match",
    amber: "Amber: pause and verify",
    red: "Red: do not use this pack"
  };
  var summaries = {
    green: "The printed details match the demo registry and no warning was found. This is a registry match, not proof the pack is genuine, so still check the seal, spelling and print quality.",
    amber: "Something needs a second look before you use this medicine. Ask a registered pharmacist to verify the pack.",
    red: "At least one serious warning sign was found. Do not use this medicine. Keep the pack, return it if you can, and report it."
  };
  return { verdict: verdict, title: titles[verdict], summary: summaries[verdict], reasons: reasons };
}

/* Scale the demo dashboard to a 7 / 30 / 90 day window. Pure + testable. */
function dashboardFor(days) {
  var f = days / DASHBOARD.baseDays;
  function scale(n) { return Math.round(n * f); }
  return {
    days: days,
    scans: { green: scale(DASHBOARD.scans.green), amber: scale(DASHBOARD.scans.amber), red: scale(DASHBOARD.scans.red) },
    reportsByCategory: DASHBOARD.reportsByCategory.map(function (r) { return { label: r.label, count: scale(r.count) }; }),
    hotspots: DASHBOARD.hotspots.map(function (h) { return { place: h.place, risk: h.risk, reports: scale(h.reports) }; }),
    recentReports: DASHBOARD.recentReports, duplicateCodeAttempts: DASHBOARD.duplicateCodeAttempts, auditTrail: DASHBOARD.auditTrail
  };
}


/* Unique code check. Pure function so it can be tested in Node.
   priorLocalChecks = times this code was already checked in this browser.
   Valid and unused is green, checked before is amber, unknown is red.
   Green means a registry match. It does not prove the pack is genuine. */
function normaliseCode(raw) {
  return String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
}
function checkUniqueCode(rawCode, priorLocalChecks) {
  priorLocalChecks = priorLocalChecks || 0;
  var code = normaliseCode(rawCode);
  var disclosure = "Simulated prototype code. It was not issued by a manufacturer or by NAFDAC, and no server was contacted. Duplicate history in this demo is local to the current browser, so a check on another phone would not be detected here.";
  if (!/^MC-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
    return {
      verdict: "red", status: "invalid", code: code,
      title: "Red: code format not recognised",
      summary: "That does not look like a MediCheck unique code. Check the characters under the scratch panel and try again. If the code still fails, do not use the pack until a pharmacist has checked it.",
      reasons: [
        { status: "fail", text: "Format check failed. Demo codes look like MC-7K4P-9X2Q." },
        { status: "warn", text: disclosure }
      ],
      product: null, priorChecks: 0
    };
  }
  var found = UNIQUE_CODES.filter(function (c) { return c.code === code; })[0] || null;
  if (!found) {
    return {
      verdict: "red", status: "invalid", code: code,
      title: "Red: code not recognised",
      summary: "This code is not in the demo registry. A code that the registry does not know is a strong warning sign. Do not use the pack. Keep it and the receipt, and report it.",
      reasons: [
        { status: "fail", text: "No registry record for code " + code + "." },
        { status: "warn", text: disclosure }
      ],
      product: null, priorChecks: 0
    };
  }
  var prior = found.seededChecks + priorLocalChecks;
  if (prior > 0) {
    return {
      verdict: "amber", status: "duplicate", code: code,
      title: "Amber: this code was checked before",
      summary: "This code matches " + found.name + " batch " + found.batch + ", but it has already been checked " + prior + (prior === 1 ? " time" : " times") + ". That can be the same pack checked again, or one code copied onto other packs. In this demo the duplicate history is local to the current browser, apart from the seeded demo example, so a check on another phone would not be detected here. Pause and ask a registered pharmacist to verify the pack before use.",
      reasons: [
        { status: "pass", text: "Registry match for " + found.name + ", batch " + found.batch + ", registration " + found.reg + " (" + found.maker + ")." },
        { status: "warn", text: "Duplicate warning: checked " + prior + (prior === 1 ? " time" : " times") + " before" + (found.firstChecked ? ", " + found.firstChecked : " on this device") + ". A copied code would warn in exactly this way." },
        { status: "warn", text: disclosure }
      ],
      product: found, priorChecks: prior
    };
  }
  return {
    verdict: "green", status: "valid", code: code,
    title: "Green: code matches, not checked before in this demo",
    summary: "This code matches " + found.name + " batch " + found.batch + " in the demo registry, and it has not been checked before in this browser. That is a registry match, not proof the physical pack is genuine. Still check the seal, spelling and print quality, and keep your receipt.",
    reasons: [
      { status: "pass", text: "Registry match for " + found.name + ", batch " + found.batch + ", registration " + found.reg + " (" + found.maker + ")." },
      { status: "pass", text: "First check recorded for this code in this browser. Checking it again here will show the amber duplicate warning. A check on another phone would not be detected in this demo." },
      { status: "warn", text: disclosure }
    ],
    product: found, priorChecks: 0
  };
}

/* Report pattern analysis. Transparent local rules over sample reports.
   This is not a live AI model and it does not use live NAFDAC data. It
   extracts structured signals, compares them with earlier reports, and
   produces the pattern matches and risk summary a production AI layer
   would hand to a human reviewer. The score prompts review. It is not
   proof against any seller. */
var KNOWN_PLACES = ["Dugbe", "Mokola", "Bodija", "Ibadan", "Ikeja", "Idumota", "Lagos Island", "Lagos", "Sabon Gari", "Kano", "Mile 1", "Port Harcourt", "Wuse", "Utako", "Abuja"];
function extractReportSignals(report) {
  report = report || {};
  var text = [report.name, report.batch, report.seller, report.place, report.category, report.details].join(" ");
  var batchMatch = /\b[A-Z]{3}-\d{4,5}\b/.exec(norm(text));
  var product = null;
  REGISTRY.forEach(function (e) {
    if (!product && e.keywords.some(function (k) { return norm(report.name).indexOf(norm(k)) !== -1; })) product = e.name;
  });
  var places = KNOWN_PLACES.filter(function (place) {
    return norm(text).indexOf(norm(place)) !== -1;
  });
  var signals = [];
  var detailText = norm(report.details) + " " + norm(report.category);
  if (/(SEAL|COPIED|PACKAGING|PRINT)/.test(detailText)) signals.push("packaging or seal concern");
  if (/(SPELLING|COLOUR|COLOR)/.test(detailText)) signals.push("spelling or colour concern");
  if (/(PRICE|CHEAP|BELOW NORMAL)/.test(detailText)) signals.push("price far below normal");
  if (/EXPIRED/.test(detailText)) signals.push("expired stock concern");
  if (/RECALL/.test(detailText)) signals.push("recalled batch concern");
  if (/(ROADSIDE|STALL|HAWKER|WHATSAPP|NO RECEIPT)/.test(norm(report.seller))) signals.push("informal seller");
  return {
    product: product || (report.name || "Unknown product"),
    batch: batchMatch ? batchMatch[0] : norm(report.batch),
    seller: String(report.seller || "").trim(),
    location: places.length ? places.slice(0, 2).join(", ") : "Location not stated",
    places: places,
    category: report.category || "Other concern",
    signals: signals
  };
}
function sameSeller(a, b) {
  var x = norm(a), y = norm(b);
  if (!x || !y) return false;
  var core = function (s) { return s.replace(/,.*$/, "").trim(); };
  return x === y || core(x) === core(y);
}
function analyseReport(report, priorReports) {
  priorReports = priorReports || DEMO_REPORT_POOL;
  var extracted = extractReportSignals(report);
  var sameBatch = [], sameSellerList = [], sameLocation = [], sameProduct = [];
  priorReports.forEach(function (prior) {
    var p = extractReportSignals(prior);
    if (extracted.batch && p.batch === extracted.batch) sameBatch.push(prior);
    if (sameSeller(extracted.seller, prior.seller)) sameSellerList.push(prior);
    if (extracted.places.some(function (place) { return p.places.indexOf(place) !== -1; })) sameLocation.push(prior);
    if (p.product === extracted.product) sameProduct.push(prior);
  });
  var categoryBase = {
    "Recalled batch": 40,
    "Batch or registration does not match": 35,
    "Same pack scanned many times": 35,
    "Packaging looks copied or poor quality": 30,
    "Expired but still being sold": 25,
    "Other concern": 15
  };
  var score = categoryBase[extracted.category] || 15;
  var patterns = [];
  if (sameBatch.length) {
    score += Math.min(30, sameBatch.length * 15);
    patterns.push("Batch " + extracted.batch + " already appears in " + sameBatch.length + " earlier demo report" + (sameBatch.length === 1 ? "" : "s") + " (" + sameBatch.map(function (r) { return r.ref; }).join(", ") + ").");
  }
  if (sameSellerList.length) {
    score += Math.min(20, sameSellerList.length * 10);
    patterns.push("The same seller appears in " + sameSellerList.length + " earlier demo report" + (sameSellerList.length === 1 ? "" : "s") + ".");
  }
  if (sameLocation.length) {
    score += Math.min(15, sameLocation.length * 5);
    patterns.push(sameLocation.length + " earlier demo report" + (sameLocation.length === 1 ? "" : "s") + " mention" + (sameLocation.length === 1 ? "s" : "") + " the same location signals (" + extracted.location + ").");
  }
  var recalled = RECALLS.some(function (r) { return norm(r.batch) === extracted.batch; });
  if (recalled) { score += 25; patterns.push("Batch " + extracted.batch + " is on the demo recall list."); }
  var knownBatch = REGISTRY.some(function (e) { return norm(e.batch) === extracted.batch; });
  var knownProduct = REGISTRY.some(function (e) { return e.name === extracted.product; });
  if (knownProduct && extracted.batch && !knownBatch && !recalled) {
    score += 15;
    patterns.push("Batch " + extracted.batch + " is not a known batch for " + extracted.product + " in the demo registry.");
  }
  if (extracted.signals.indexOf("informal seller") !== -1) {
    score += 10;
    patterns.push("The seller description sounds informal, with no clear registered pharmacy record.");
  }
  if (!patterns.length) patterns.push("No repeated batch, seller or location pattern was found in the earlier demo reports.");
  score = Math.max(0, Math.min(100, score));
  var riskLevel = score >= 70 ? "High" : score >= 40 ? "Watch" : "Low";
  var summary = riskLevel === "High"
    ? "High review priority. This report repeats signals already seen in earlier demo reports, so a human reviewer should look at the batch, seller and location together before more packs are sold."
    : riskLevel === "Watch"
      ? "Watch level. Some warning signals are present. A human reviewer should check the pack details and seller record, and watch for another report with the same batch or seller."
      : "Low review priority on pattern signals alone. Keep the report on record, because one more matching report would raise the pattern score.";
  return {
    extracted: extracted,
    matches: { sameBatch: sameBatch, sameSeller: sameSellerList, sameLocation: sameLocation, sameProduct: sameProduct },
    patterns: patterns,
    riskScore: score,
    riskLevel: riskLevel,
    riskSummary: summary,
    recommendedAction: riskLevel === "High"
      ? "Human review first. Verify the batch with the regulator record, inspect the seller, and consider a local warning if the pattern is confirmed."
      : "Human review. Confirm the pack and seller details, then keep watching for a repeated batch, seller or location."
  };
}
function clusterReports(reports) {
  function clusters(keyFn) {
    var counts = {};
    (reports || []).forEach(function (r) {
      var key = keyFn(r);
      if (key) counts[key] = (counts[key] || 0) + 1;
    });
    return Object.keys(counts).filter(function (k) { return counts[k] >= 2; })
      .map(function (k) { return { label: k, count: counts[k] }; })
      .sort(function (a, b) { return b.count - a.count || a.label.localeCompare(b.label); });
  }
  return {
    repeatedBatches: clusters(function (r) { return extractReportSignals(r).batch; }),
    repeatedSellers: clusters(function (r) { return String(r.seller || "").replace(/,.*$/, "").trim(); }),
    repeatedLocations: clusters(function (r) { var s = extractReportSignals(r); return s.places.length ? s.places[0] : ""; })
  };
}


/* AI Report Intelligence client. The browser calls a secure Cloudflare
   Worker endpoint. No model API key exists in this file or in GitHub.
   AI extraction and the deterministic rules engine stay separate:
   AI extracts structured signals, rules score repeated patterns,
   and a human reviewer decides. If the endpoint is not configured or
   the response fails validation, the UI falls back to local rules and
   labels it AI unavailable. It never fakes an AI result. */
var AI_ENDPOINT = "https://medicheck-ai.joolaniyi1.workers.dev/analyse"; /* Public secure Worker URL only. No API key in browser. */
function validateAiExtraction(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  var fields = ["medicine", "batch", "seller", "location", "category", "summary"];
  var out = {};
  for (var i = 0; i < fields.length; i++) {
    var field = fields[i];
    if (typeof raw[field] !== "string") return null;
    out[field] = raw[field].trim().slice(0, field === "summary" ? 600 : 160);
  }
  if (!Array.isArray(raw.warningIndicators) ||
      raw.warningIndicators.some(function (x) { return typeof x !== "string"; })) return null;
  out.warningIndicators = raw.warningIndicators.map(function (x) { return x.trim().slice(0, 120); })
    .filter(Boolean).slice(0, 8);
  var confidence = Number(raw.confidence);
  if (!isFinite(confidence)) return null;
  out.confidence = Math.max(0, Math.min(1, confidence));
  return out;
}
function validateAiResponse(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.source === "gemini") {
    var extraction = validateAiExtraction(raw.extraction);
    if (!extraction) return null;
    return { source: "gemini", model: String(raw.model || "").slice(0, 80),
             extraction: extraction, humanReviewRequired: true };
  }
  /* Deployed secure Worker shape: structured Gemini extraction at top level. */
  if (typeof raw.medicine === "string" && Array.isArray(raw.indicators)) {
    var mapped = validateAiExtraction({
      medicine: raw.medicine, batch: String(raw.batch || ""), seller: String(raw.seller || ""),
      location: String(raw.location || ""), category: String(raw.review_priority || "review"),
      summary: String(raw.explanation || ""), warningIndicators: raw.indicators,
      confidence: raw.review_priority === "high" ? 0.9 : raw.review_priority === "medium" ? 0.7 : 0.5
    });
    if (!mapped) return null;
    return { source: "gemini", model: "Gemini via secure Worker", extraction: mapped, humanReviewRequired: true };
  }
  return null;
}
function aiEndpointIsUsable(endpoint) {
  if (!endpoint || typeof endpoint !== "string") return false;
  try {
    var u = new URL(endpoint);
    return u.protocol === "https:" ||
      (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1"));
  } catch (e) { return false; }
}
function aiFallbackState(endpoint, error) {
  return {
    available: false,
    label: "AI unavailable: local rules only",
    reason: !aiEndpointIsUsable(endpoint)
      ? "No secure AI endpoint is configured for this demo yet."
      : "The secure AI endpoint could not return a validated extraction" +
        (error ? " (" + String(error).slice(0, 120) + ")" : "") + "."
  };
}

function caseQueue(reports, duplicateAttempts) {
  var counts = { pending: 0, underReview: 0, escalated: 0, resolved: 0 };
  (reports || []).forEach(function (r) {
    if (r.status === "Pending") counts.pending++;
    else if (r.status === "Under review") counts.underReview++;
    else if (r.status === "Escalated") counts.escalated++;
    else if (r.status === "Resolved") counts.resolved++;
    else counts.pending++;
  });
  var duplicates = (duplicateAttempts || []).slice().sort(function (a,b){ return b.attempts-a.attempts; });
  return { counts: counts, total: (reports||[]).length, duplicateAttempts: duplicates,
    duplicateTotal: duplicates.reduce(function(a,d){return a+d.attempts;},0) };
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { checkPack: checkPack, verifyPharmacy: verifyPharmacy, dashboardFor: dashboardFor,
    checkUniqueCode: checkUniqueCode, normaliseCode: normaliseCode,
    extractReportSignals: extractReportSignals, analyseReport: analyseReport, clusterReports: clusterReports, caseQueue: caseQueue,
    validateAiExtraction: validateAiExtraction, validateAiResponse: validateAiResponse,
    aiEndpointIsUsable: aiEndpointIsUsable, aiFallbackState: aiFallbackState,
    EXAMPLES: EXAMPLES, RECALLS: RECALLS, REGISTRY: REGISTRY, PHARMACIES: PHARMACIES, DASHBOARD: DASHBOARD,
    UNIQUE_CODES: UNIQUE_CODES, UNIQUE_CODE_EXAMPLES: UNIQUE_CODE_EXAMPLES,
    DEMO_REPORT_POOL: DEMO_REPORT_POOL, PATTERN_EXAMPLE_REPORT: PATTERN_EXAMPLE_REPORT };
}

/* ---------- Browser UI (skipped under Node) ---------- */
if (typeof document !== "undefined") {
  var $ = function (id) { return document.getElementById(id); };
  var HISTORY_KEY = "medicheck-history-v1";
  var REPORT_KEY = "medicheck-reports-v1";
  var CODE_KEY = "medicheck-unique-codes-v1";
  var lastCheck = null;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString("en-NG"); }

  function readForm() {
    return { name: $("f-name").value.trim(), batch: $("f-batch").value.trim(), expiry: $("f-expiry").value, reg: $("f-reg").value.trim(), seller: $("f-seller").value.trim() };
  }
  function fillForm(p) {
    $("f-name").value = p.name; $("f-batch").value = p.batch; $("f-expiry").value = p.expiry;
    $("f-reg").value = p.reg; $("f-seller").value = p.seller || "";
  }

  function runCheck(pack) {
    var history = load(HISTORY_KEY);
    var prior = history.filter(function (h) {
      return norm(h.batch) === norm(pack.batch) && norm(h.reg) === norm(pack.reg);
    }).length;
    var result = checkPack(pack, prior);
    lastCheck = { pack: pack, result: result };
    history.unshift({ name: pack.name, batch: pack.batch, expiry: pack.expiry, reg: pack.reg, seller: pack.seller, verdict: result.verdict, at: new Date().toISOString() });
    save(HISTORY_KEY, history.slice(0, 50));
    renderResult(pack, result);
    renderHistory(); renderStats();
    $("r-name").value = pack.name; $("r-batch").value = pack.batch; $("r-seller").value = pack.seller || "";
    if (result.verdict === "red") {
      var recalled = RECALLS.some(function (r) { return norm(r.batch) === norm(pack.batch); });
      $("r-category").value = recalled ? "Recalled batch" : "Batch or registration does not match";
    }
    var box = $("result");
    box.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }

  function renderResult(pack, result) {
    var box = $("result");
    box.className = "card result result-" + result.verdict;
    document.querySelectorAll(".light").forEach(function (l) {
      l.classList.toggle("on", l.getAttribute("data-light") === result.verdict);
    });
    box.querySelector(".result-kicker").textContent = pack.name + " · Batch " + pack.batch;
    $("result-title").textContent = result.title;
    $("result-summary").textContent = result.summary;
    var icons = { pass: "✓", warn: "!", fail: "✕" };
    var words = { pass: "Passed", warn: "Warning", fail: "Failed" };
    $("result-reasons").innerHTML = result.reasons.map(function (r) {
      return '<li class="' + r.status + '"><span class="icon" aria-hidden="true">' + icons[r.status] +
        '</span><span><span class="sr-only">' + words[r.status] + ": </span>" + esc(r.text) + "</span></li>";
    }).join("");
    var next = {
      green: "Check the seal is unbroken and the print is sharp, keep your receipt, and use the medicine only as directed by a health professional.",
      amber: "Do not rush. Show the pack to a registered pharmacist, compare it with a pack from a registered pharmacy, and buy elsewhere if anything still looks wrong.",
      red: "Do not use it. Keep the pack and receipt, return it to the seller if it is safe to do so, report it below, and get a replacement from a registered pharmacy."
    }[result.verdict];
    var n = $("result-next");
    n.hidden = false;
    n.innerHTML = "<strong>What to do next</strong>" + esc(next) + "<br><span>Pack authentication is not independently established by printed details alone. A registry match does not prove the physical pack is genuine. Check the unique code where one is printed.</span>";
    $("result-actions").hidden = false;
  }

  function renderStats() {
    var h = load(HISTORY_KEY);
    $("stat-total").textContent = h.length;
    $("stat-green").textContent = h.filter(function (x) { return x.verdict === "green"; }).length;
    $("stat-amber").textContent = h.filter(function (x) { return x.verdict === "amber"; }).length;
    $("stat-red").textContent = h.filter(function (x) { return x.verdict === "red"; }).length;
  }

  function renderHistory() {
    var h = load(HISTORY_KEY), el = $("history-list");
    if (!h.length) { el.className = "list-empty"; el.textContent = "No checks yet. Tap an example pack to start."; return; }
    el.className = "";
    el.innerHTML = h.map(function (x, i) {
      var when = new Date(x.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
      return '<button type="button" class="history-item" data-history="' + i + '" aria-label="Run this check again: ' + esc(x.name) + ", batch " + esc(x.batch) + ', previous result ' + x.verdict + '"><span><strong>' + esc(x.name) +
        "</strong><small>Batch " + esc(x.batch) + " · Expiry " + esc(x.expiry) + " · " + esc(when) +
        '</small></span><span class="pill pill-' + x.verdict + '">' + x.verdict + "</span></button>";
    }).join("");
    el.querySelectorAll("[data-history]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var x = load(HISTORY_KEY)[Number(btn.getAttribute("data-history"))];
        if (x) { fillForm(x); runCheck(x); }
      });
    });
  }

  function renderRecalls(filter) {
    var q = norm(filter);
    var list = RECALLS.filter(function (r) { return !q || norm(r.name + " " + r.batch + " " + r.reg).indexOf(q) !== -1; });
    $("recall-list").innerHTML = list.length ? list.map(function (r) {
      return '<article class="recall"><div class="recall-top"><strong>' + esc(r.name) + '</strong>' +
        '<span class="pill pill-' + (r.severity === "High" ? "red" : "amber") + '">' + esc(r.severity) + " severity</span></div>" +
        '<span class="batch">Batch ' + esc(r.batch) + "</span><small> · Reg. " + esc(r.reg) + " · Recalled " + esc(r.date) + "</small><p>" + esc(r.reason) + "</p></article>";
    }).join("") : '<p class="list-empty">No recalled batch matches that search.</p>';
    $("recall-count").textContent = list.length + " of " + RECALLS.length + " demo recalls shown";
  }

  function renderReports() {
    var reports = load(REPORT_KEY), el = $("report-list");
    if (!reports.length) { el.className = "list-empty"; el.textContent = "No reports yet."; return; }
    el.className = "";
    el.innerHTML = reports.map(function (r) {
      return '<div class="report-item"><span><strong>' + esc(r.name) + " · " + esc(r.batch) + "</strong><small>" +
        esc(r.category) + " · " + esc(r.seller || "Seller not recorded") + "</small></span>" +
        '<span class="pill pill-red">' + esc(r.ref) + "</span></div>";
    }).join("");
  }

  /* ----- Example packs ----- */
  document.querySelectorAll("[data-example]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var pack = EXAMPLES[btn.getAttribute("data-example")];
      document.querySelectorAll("[data-example]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      fillForm(pack); $("form-error").hidden = true; runCheck(pack);
    });
  });

  $("check-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var pack = readForm();
    if (!pack.name || !pack.batch || !pack.expiry || !pack.reg) {
      var err = $("form-error");
      err.textContent = "Please fill in the medicine name, batch number, expiry date and registration number. All four are printed on the pack.";
      err.hidden = false;
      var first = !pack.name ? "f-name" : !pack.batch ? "f-batch" : !pack.expiry ? "f-expiry" : "f-reg";
      $(first).focus();
      return;
    }
    $("form-error").hidden = true;
    runCheck(pack);
  });

  /* ----- Simulated barcode scan: camera frame, stages, progress, cancel ----- */
  var scanTimers = [];
  function stopScan() { scanTimers.forEach(clearTimeout); scanTimers = []; }
  $("scan-btn").addEventListener("click", function () {
    var box = $("scan-box"), text = $("scan-text"), bar = $("scan-progress-bar"),
        stepsEl = $("scan-steps"), btn = $("scan-btn");
    stopScan();
    box.hidden = false; btn.disabled = true; btn.textContent = "Scanning…";
    var stages = [
      { at: 0, pct: 8, text: "Camera on (simulated). Point it at the barcode on the pack…", step: 0 },
      { at: 700, pct: 38, text: "Barcode found. Holding steady…", step: 1 },
      { at: 1400, pct: 68, text: "Reading batch PCM-24081 and registration DEMO-04-8821…", step: 2 },
      { at: 2050, pct: 92, text: "Checking expiry, recalls and duplicate scans…", step: 3 },
      { at: 2550, pct: 100, text: "Scan complete. Here is your result.", step: 4 }
    ];
    var speed = reducedMotion ? 0.15 : 1;
    stages.forEach(function (s) {
      scanTimers.push(setTimeout(function () {
        text.textContent = s.text;
        bar.style.width = s.pct + "%";
        $("scan-progress").setAttribute("aria-valuenow", s.pct);
        stepsEl.querySelectorAll("li").forEach(function (li, i) {
          li.classList.toggle("done", i < s.step);
          li.classList.toggle("active", i === s.step);
        });
      }, s.at * speed));
    });
    scanTimers.push(setTimeout(function () {
      box.hidden = true; btn.disabled = false; btn.textContent = "▦ Simulate scan";
      bar.style.width = "0%";
      fillForm(EXAMPLES.genuine);
      runCheck(EXAMPLES.genuine);
    }, 2900 * speed));
    box.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  });
  $("scan-cancel").addEventListener("click", function () {
    stopScan();
    $("scan-box").hidden = true;
    var btn = $("scan-btn"); btn.disabled = false; btn.textContent = "▦ Simulate scan";
    $("scan-text").textContent = "Scan cancelled. You can type the pack details instead.";
    btn.focus();
  });

  $("copy-result").addEventListener("click", function () {
    if (!lastCheck) return;
    var p = lastCheck.pack, r = lastCheck.result, btn = this;
    var text = "MediCheck result: " + r.title + "\n" + p.name + " · Batch " + p.batch + " · Expiry " + p.expiry +
      " · Reg. " + p.reg + " · Seller: " + (p.seller || "not recorded") + "\n" +
      r.reasons.map(function (x) { return "- " + x.text; }).join("\n") +
      "\nMediCheck does not diagnose or replace a pharmacist.";
    function done() { btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = "Copy result"; }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else { done(); }
  });


  /* ----- Unique code prototype (simulated codes, local memory only) ----- */
  function renderCodeResult(result) {
    var box = $("code-result");
    box.className = "card result result-" + result.verdict;
    box.querySelector(".result-kicker").textContent = "Unique code prototype · " + (result.code || "no code");
    $("code-result-title").textContent = result.title;
    $("code-result-summary").textContent = result.summary;
    var icons = { pass: "✓", warn: "!", fail: "✕" };
    var words = { pass: "Passed", warn: "Warning", fail: "Failed" };
    $("code-result-reasons").innerHTML = result.reasons.map(function (r) {
      return '<li class="' + r.status + '"><span class="icon" aria-hidden="true">' + icons[r.status] +
        '</span><span><span class="sr-only">' + words[r.status] + ": </span>" + esc(r.text) + "</span></li>";
    }).join("");
    var next = {
      green: "Keep your receipt and check the seal and print quality. If this same code is checked again in this browser, MediCheck will warn that it was checked before. This demo does not detect checks on another phone.",
      amber: "Ask a registered pharmacist to verify this pack. If this is not the same physical pack you checked before, treat the repeated code as suspicious and report it.",
      red: "Do not use this pack. Keep the pack and receipt, return it if it is safe to do so, report it below, and buy a replacement from a registered pharmacy."
    }[result.verdict];
    var n = $("code-result-next");
    n.hidden = false;
    n.innerHTML = "<strong>What to do next</strong>" + esc(next) + "<br><span>Pack authentication is not independently established by printed details alone. A registry match does not prove the physical pack is genuine. Check the unique code where one is printed.</span>";
  }
  function runCodeCheck(rawCode) {
    var code = normaliseCode(rawCode);
    var checked = load(CODE_KEY);
    var priorLocal = checked.filter(function (c) { return c === code; }).length;
    var result = checkUniqueCode(code, priorLocal);
    if (result.product) {
      checked.push(code);
      save(CODE_KEY, checked.slice(-50));
    }
    renderCodeResult(result);
    $("code-result").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
    return result;
  }
  document.querySelectorAll("[data-code]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $("f-code").value = btn.getAttribute("data-code");
      $("code-error").hidden = true;
      runCodeCheck(btn.getAttribute("data-code"));
    });
  });
  $("code-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var code = $("f-code").value.trim();
    if (!code) {
      var err = $("code-error");
      err.textContent = "Enter a unique code, or tap one of the example codes above.";
      err.hidden = false; $("f-code").focus(); return;
    }
    $("code-error").hidden = true;
    runCodeCheck(code);
  });
  $("code-reset").addEventListener("click", function () {
    save(CODE_KEY, []);
    var box = $("code-result");
    box.className = "card result result-empty";
    box.querySelector(".result-kicker").textContent = "Unique code prototype";
    $("code-result-title").textContent = "Demo codes reset on this device";
    $("code-result-summary").textContent = "Codes checked in this browser have been forgotten, so the valid demo code will show green again on its next check. The code that was already checked in the demo story will still show amber.";
    $("code-result-reasons").innerHTML = "";
    $("code-result-next").hidden = true;
  });

  /* ----- Report pattern analysis (local rules, sample reports) ----- */
  function analysisHTML(analysis, heading) {
    var e = analysis.extracted;
    var pill = analysis.riskLevel === "High" ? "red" : analysis.riskLevel === "Watch" ? "amber" : "green";
    return '<div class="intel-box"><div class="intel-head"><strong>' + esc(heading) + "</strong>" +
      '<span class="pill pill-' + pill + '">' + esc(analysis.riskLevel) + " risk · " + analysis.riskScore + "/100</span></div>" +
      '<dl class="signal-grid">' +
      "<div><dt>Product</dt><dd>" + esc(e.product) + "</dd></div>" +
      "<div><dt>Batch</dt><dd>" + esc(e.batch || "Not stated") + "</dd></div>" +
      "<div><dt>Seller</dt><dd>" + esc(e.seller || "Not stated") + "</dd></div>" +
      "<div><dt>Location signals</dt><dd>" + esc(e.location) + "</dd></div>" +
      "<div><dt>Category</dt><dd>" + esc(e.category) + "</dd></div>" +
      "<div><dt>Detail signals</dt><dd>" + esc(e.signals.length ? e.signals.join(", ") : "None extracted") + "</dd></div>" +
      "</dl>" +
      '<ul class="pattern-list">' + analysis.patterns.map(function (pattern) {
        return "<li>" + esc(pattern) + "</li>";
      }).join("") + "</ul>" +
      "<p><strong>Risk summary for human review.</strong> " + esc(analysis.riskSummary) + "</p>" +
      "<p class=\"fineprint\">" + esc(analysis.recommendedAction) + " Demo pattern analysis with local rules over sample reports. Not a live AI model and not live NAFDAC data.</p></div>";
  }
  function renderIntelligence(latestReport) {
    var userReports = load(REPORT_KEY);
    var allReports = DEMO_REPORT_POOL.concat(userReports);
    var latest = latestReport || PATTERN_EXAMPLE_REPORT;
    var prior = DEMO_REPORT_POOL.concat(userReports.filter(function (r) { return !latestReport || r.ref !== latestReport.ref; }));
    $("intel-latest").innerHTML = analysisHTML(analyseReport(latest, prior),
      latestReport ? "Latest report analysed" : "Example report analysed against earlier demo reports");
    var clusters = clusterReports(allReports);
    function clusterCard(title, items, emptyText) {
      return '<div class="intel-card"><h4>' + esc(title) + "</h4>" + (items.length
        ? "<ul>" + items.map(function (item) {
            return "<li><strong>" + esc(item.label) + "</strong><span>" + item.count + " reports</span></li>";
          }).join("") + "</ul>"
        : "<p class=\"muted\">" + esc(emptyText) + "</p>") + "</div>";
    }
    $("intel-patterns").innerHTML =
      clusterCard("Repeated batches", clusters.repeatedBatches, "No batch repeats yet.") +
      clusterCard("Repeated sellers", clusters.repeatedSellers, "No seller repeats yet.") +
      clusterCard("Repeated locations", clusters.repeatedLocations, "No location repeats yet.");
  }


  /* ----- AI Report Intelligence (secure Worker, honest fallback) ----- */
  function configuredAiEndpoint() {
    var params = new URLSearchParams(window.location.search);
    return params.get("aiEndpoint") || localStorage.getItem("medicheck-ai-endpoint") || AI_ENDPOINT;
  }
  function aiResultHTML(ai, rulesAnalysis) {
    var e = ai.extraction;
    return '<div class="intel-box"><div class="intel-head"><strong>AI extraction (Gemini via secure Worker)</strong>' +
      '<span class="pill ' + (e.confidence >= 0.75 ? "pill-amber" : "pill-neutral") + '">model confidence ' + Math.round(e.confidence * 100) + '% (not calibrated)</span></div>' +
      '<dl class="signal-grid">' +
      "<div><dt>Medicine</dt><dd>" + esc(e.medicine || "Not stated") + "</dd></div>" +
      "<div><dt>Batch</dt><dd>" + esc(e.batch || "Not stated") + "</dd></div>" +
      "<div><dt>Seller</dt><dd>" + esc(e.seller || "Not stated") + "</dd></div>" +
      "<div><dt>Location</dt><dd>" + esc(e.location || "Not stated") + "</dd></div>" +
      "<div><dt>Category</dt><dd>" + esc(e.category || "Not stated") + "</dd></div>" +
      "<div><dt>Warning indicators</dt><dd>" + esc(e.warningIndicators.length ? e.warningIndicators.join(", ") : "None extracted") + "</dd></div>" +
      "</dl><p>" + esc(e.summary) + "</p>" +
      '<p class="fineprint">Model confidence is the model self report, not a calibrated probability. AI extracted the signals above. The separate rules engine scored repeated patterns below. A human reviewer must decide. AI does not prove a pack is counterfeit.</p></div>' +
      analysisHTML(rulesAnalysis, "Rules engine pattern score (separate from AI)");
  }
  function aiFallbackHTML(state, rulesAnalysis) {
    return '<div class="intel-box"><div class="intel-head"><strong>' + esc(state.label) + '</strong>' +
      '<span class="pill pill-amber">fallback</span></div>' +
      "<p>" + esc(state.reason) + " No AI result is being claimed. The transparent local rules analysis below still runs over sample reports.</p></div>" +
      analysisHTML(rulesAnalysis, "Local rules pattern score");
  }
  function currentReportForAi() {
    return {
      name: $("r-name").value.trim(), batch: $("r-batch").value.trim(),
      seller: $("r-seller").value.trim(), category: $("r-category").value,
      details: $("r-details").value.trim()
    };
  }
  var aiButton = $("ai-analyse-btn");
  if (aiButton) {
    aiButton.addEventListener("click", function () {
      var report = currentReportForAi();
      if (!report.name && !report.details) {
        report = PATTERN_EXAMPLE_REPORT;
        $("r-name").value = report.name; $("r-batch").value = report.batch;
        $("r-seller").value = report.seller; $("r-category").value = report.category;
        $("r-details").value = report.details;
      }
      var rulesAnalysis = analyseReport(report, DEMO_REPORT_POOL);
      var endpoint = configuredAiEndpoint();
      var box = $("ai-analysis");
      if (!aiEndpointIsUsable(endpoint)) {
        box.innerHTML = aiFallbackHTML(aiFallbackState(endpoint, ""), rulesAnalysis);
        return;
      }
      aiButton.disabled = true; aiButton.textContent = "Analysing with AI…";
      var controller = new AbortController();
      var timer = setTimeout(function () { controller.abort(); }, 15000);
      var reportText = [report.name, "Batch " + report.batch, "Seller: " + report.seller,
        "Category: " + report.category, report.details].join(". ");
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: reportText, reportText: reportText }),
        signal: controller.signal
      }).then(function (response) {
        if (!response.ok) throw new Error("endpoint returned " + response.status);
        return response.json();
      }).then(function (raw) {
        var ai = validateAiResponse(raw);
        if (!ai) throw new Error("extraction failed validation");
        box.innerHTML = aiResultHTML(ai, rulesAnalysis);
      }).catch(function (error) {
        box.innerHTML = aiFallbackHTML(aiFallbackState(endpoint, error && error.message), rulesAnalysis);
      }).finally(function () {
        clearTimeout(timer);
        aiButton.disabled = false; aiButton.textContent = "Analyse report with AI";
      });
    });
  }

  /* ----- Pharmacy verification flow ----- */
  function renderPharmacyResult(result) {
    var box = $("pharmacy-result");
    var cls = result.status === "verified" ? "verified" : "unverified";
    box.className = "pharmacy-result " + cls;
    box.hidden = false;
    var icons = { pass: "✓", warn: "!", fail: "✕" };
    box.innerHTML =
      '<div class="pharmacy-head"><span class="verify-badge" aria-hidden="true">' + (result.status === "verified" ? "✓" : "!") + "</span>" +
      "<div><h3>" + esc(result.title) + "</h3><p>" + esc(result.summary) + "</p></div></div>" +
      '<ol class="verify-steps">' + result.steps.map(function (s, i) {
        return '<li class="vstep ' + s.status + '" style="--i:' + i + '"><span class="icon" aria-hidden="true">' + icons[s.status] +
          "</span><span><strong>" + esc(s.label) + "</strong><small>" + esc(s.text) + "</small></span></li>";
      }).join("") + "</ol>" +
      (result.pharmacy ? '<p class="fineprint">Demo record: ' + esc(result.pharmacy.name) + ", " + esc(result.pharmacy.area) + ", " +
        esc(result.pharmacy.city) + " · Licence " + esc(result.pharmacy.licence) + " · Status " + esc(result.pharmacy.status) + " · Record updated " + esc(result.pharmacy.updated) + " · Source: " + esc(result.pharmacy.source) + ". Sample data only, not a live licence register.</p>" : '<p class="fineprint">No matching demo record. Source checked: demo pharmacy directory sample. That is not proof about a real seller.</p>');
    box.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest" });
  }
  $("pharmacy-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("p-name").value.trim(), licence = $("p-licence").value.trim(), city = $("p-city").value;
    var err = $("pharmacy-error");
    if (!name || !licence || !city) {
      err.textContent = "Enter the pharmacy name, licence number and city. All three are required for verified status.";
      err.hidden = false; (!name ? $("p-name") : $("p-licence")).focus(); return;
    }
    err.hidden = true;
    renderPharmacyResult(verifyPharmacy(name, licence, city));
  });
  document.querySelectorAll("[data-pharmacy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var p = PHARMACIES[Number(btn.getAttribute("data-pharmacy"))];
      if (!p) { // "unknown seller" demo button
        $("p-name").value = "QuickBuy Drugs, WhatsApp seller"; $("p-licence").value = ""; $("p-city").value = "Ibadan";
        renderPharmacyResult(verifyPharmacy("QuickBuy Drugs, WhatsApp seller", "", "Ibadan"));
        return;
      }
      $("p-name").value = p.name; $("p-licence").value = p.licence; $("p-city").value = p.city;
      renderPharmacyResult(verifyPharmacy(p.name, p.licence, p.city));
    });
  });

  /* ----- Regulator dashboard (demo aggregate data, inline SVG charts) ----- */
  function donutSVG(scans) {
    var total = scans.green + scans.amber + scans.red || 1;
    var parts = [
      { label: "Green", value: scans.green, color: "#178a4c" },
      { label: "Amber", value: scans.amber, color: "#e0a800" },
      { label: "Red", value: scans.red, color: "#c62828" }
    ];
    var r = 70, c = 2 * Math.PI * r, offset = 0, circles = "";
    parts.forEach(function (p) {
      var frac = p.value / total;
      circles += '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="26" ' +
        'stroke-dasharray="' + (frac * c).toFixed(1) + " " + c.toFixed(1) + '" stroke-dashoffset="' + (-offset * c).toFixed(1) +
        '" transform="rotate(-90 90 90)"><title>' + p.label + ": " + fmt(p.value) + " scans</title></circle>";
      offset += frac;
    });
    var legend = parts.map(function (p) {
      return '<li><span class="swatch" style="background:' + p.color + '" aria-hidden="true"></span>' + p.label +
        " <strong>" + fmt(p.value) + "</strong> (" + Math.round(p.value / total * 100) + "%)</li>";
    }).join("");
    return {
      svg: '<svg viewBox="0 0 180 180" class="donut" role="img" aria-label="Donut chart of demo scans by result. ' +
        parts.map(function (p) { return p.label + " " + fmt(p.value); }).join(", ") + ' of ' + fmt(total) + ' total.">' + circles +
        '<text x="90" y="86" text-anchor="middle" class="donut-total">' + fmt(total) + '</text>' +
        '<text x="90" y="106" text-anchor="middle" class="donut-label">demo scans</text></svg>',
      legend: legend, total: total
    };
  }

  function barRows(items, valueKey, max, suffix) {
    return items.map(function (it) {
      var pct = max ? Math.round(it[valueKey] / max * 100) : 0;
      return '<div class="bar-row"><span class="bar-label">' + esc(it.label || it.place) + "</span>" +
        '<span class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:' + pct + '%"></span></span>' +
        "<strong>" + fmt(it[valueKey]) + (suffix || "") + "</strong></div>";
    }).join("");
  }

  function renderDashboard(days) {
    var d = dashboardFor(days);
    var donut = donutSVG(d.scans);
    var reportsTotal = d.reportsByCategory.reduce(function (a, r) { return a + r.count; }, 0);
    var redRate = donut.total ? (d.scans.red / donut.total * 100).toFixed(1) : "0";
    $("kpi-scans").textContent = fmt(donut.total);
    $("kpi-reports").textContent = fmt(reportsTotal);
    $("kpi-red-rate").textContent = redRate + "%";
    $("kpi-recalls").textContent = RECALLS.length;
    $("kpi-range-label").textContent = "Demo sample data, last " + days + " days. Not live regulator figures.";
    $("chart-scans").innerHTML = donut.svg + '<ul class="chart-legend">' + donut.legend + "</ul>";
    var maxCat = Math.max.apply(null, d.reportsByCategory.map(function (r) { return r.count; }));
    $("chart-reports").innerHTML = barRows(d.reportsByCategory, "count", maxCat, "");
    $("chart-reports").setAttribute("aria-label", "Bar chart of demo suspected medicine reports by category. Highest: " +
      d.reportsByCategory[0].label + ", " + fmt(d.reportsByCategory[0].count) + " reports.");
    $("hotspot-list").innerHTML = d.hotspots.map(function (h) {
      var level = h.risk >= 70 ? "High" : h.risk >= 55 ? "Medium" : "Watch";
      return '<div class="hotspot"><div class="hotspot-top"><strong>' + esc(h.place) + "</strong>" +
        '<span class="pill pill-' + (level === "High" ? "red" : level === "Medium" ? "amber" : "green") + '">' + level + " risk · " + h.risk + "/100</span></div>" +
        '<span class="bar-track" aria-hidden="true"><span class="bar-fill risk-' + level.toLowerCase() + '" style="width:' + h.risk + '%"></span></span>' +
        "<small>" + fmt(h.reports) + " demo reports in this window. Sample data for the hackathon, not an official warning about this area.</small></div>";
    }).join("");
    $("dashboard-reports").innerHTML =
      '<table class="data-table"><caption class="sr-only">Recent demo suspected medicine reports, sample workflow records</caption><thead><tr>' +
      "<th scope=\"col\">Reference</th><th scope=\"col\">Medicine</th><th scope=\"col\">Place</th><th scope=\"col\">Category</th><th scope=\"col\">Status</th></tr></thead><tbody>" +
      d.recentReports.map(function (r) {
        return "<tr><td>" + esc(r.ref) + "</td><td><strong>" + esc(r.name) + "</strong><small>Batch " + esc(r.batch) + "</small></td><td>" +
          esc(r.place) + "</td><td>" + esc(r.category) + '</td><td><span class="pill pill-' +
          (r.status === "Escalated" ? "red" : "amber") + '">' + esc(r.status) + "</span></td></tr>";
      }).join("") + "</tbody></table>";
    var queue = caseQueue(d.recentReports, d.duplicateCodeAttempts);
    $("case-queue").innerHTML =
      '<div class="intel-grid">' +
      [["Pending",queue.counts.pending],["Under review",queue.counts.underReview],["Escalated",queue.counts.escalated],["Resolved",queue.counts.resolved]].map(function(x){
        return '<div class="intel-card"><h4>'+x[0]+'</h4><p><strong>'+x[1]+'</strong> demo cases</p></div>';}).join("") + '</div>' +
      '<h4 class="intel-subhead">Duplicate unique code attempts</h4>' +
      (queue.duplicateAttempts.length ? '<ul class="pattern-list">' + queue.duplicateAttempts.map(function(x){
        return '<li><strong>'+esc(x.code)+'</strong> · '+esc(x.product)+' · '+esc(x.place)+' · '+x.attempts+' attempts · '+esc(x.status)+'</li>';}).join("") + '</ul>'
        : '<p class="muted">No duplicate attempts in this demo window.</p>') +
      '<p class="fineprint">Sample workflow records only. Simulated codes only, and duplicate history in this demo is local to the current browser. A repeated code is a signal for human review, not proof against a seller.</p>';
    var localReports = load(REPORT_KEY);
    if (localReports.length) {
      $("case-queue").innerHTML += '<h4 class="intel-subhead">Your local pending reports</h4><ul class="pattern-list">' +
        localReports.map(function(r){ return '<li><strong>'+esc(r.ref)+'</strong> · '+esc(r.name)+' · Batch '+esc(r.batch)+' · Pending local review only. Not sent to NAFDAC.</li>'; }).join("") + '</ul>';
    }
    $("audit-trail").innerHTML = '<ul class="pattern-list">' + d.auditTrail.map(function(x){
      return '<li><strong>'+esc(x.at)+'</strong> · '+esc(x.actor)+' · '+esc(x.action)+'</li>';}).join("") + '</ul>';
    $("dashboard-alerts").innerHTML = RECALLS.map(function (r) {
      return '<div class="alert-item"><span class="alert-icon" aria-hidden="true">⚠</span><span><strong>' + esc(r.name) +
        " · Batch " + esc(r.batch) + "</strong><small>Recalled " + esc(r.date) + " · " + esc(r.severity) + " severity (demo). " + esc(r.reason) + "</small></span></div>";
    }).join("");
  }
  $("dashboard-range").addEventListener("change", function () { renderDashboard(Number(this.value)); });

  $("recall-search").addEventListener("input", function () { renderRecalls(this.value); });
  $("clear-history").addEventListener("click", function () { save(HISTORY_KEY, []); renderHistory(); renderStats(); });

  $("report-pattern-example").addEventListener("click", function () {
    $("r-name").value = PATTERN_EXAMPLE_REPORT.name;
    $("r-batch").value = PATTERN_EXAMPLE_REPORT.batch;
    $("r-seller").value = PATTERN_EXAMPLE_REPORT.seller;
    $("r-category").value = PATTERN_EXAMPLE_REPORT.category;
    $("r-details").value = PATTERN_EXAMPLE_REPORT.details;
    $("report-success").hidden = true;
    $("r-name").focus();
  });

  $("report-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var reports = load(REPORT_KEY);
    var ref = "MC-" + new Date().getFullYear() + "-" + String(1432 + reports.length).padStart(4, "0");
    reports.unshift({
      ref: ref, name: $("r-name").value.trim(), batch: $("r-batch").value.trim(),
      seller: $("r-seller").value.trim(), category: $("r-category").value,
      details: $("r-details").value.trim(), at: new Date().toISOString()
    });
    save(REPORT_KEY, reports);
    renderReports();
    var newReport = reports[0];
    var priorReports = DEMO_REPORT_POOL.concat(reports.slice(1));
    $("report-analysis").innerHTML = analysisHTML(analyseReport(newReport, priorReports),
      "Pattern analysis for report " + ref);
    renderIntelligence(newReport);
    renderDashboard(Number($("dashboard-range").value));
    var ok = $("report-success");
    ok.textContent = "Report saved in this browser only with local reference " + ref + ". It has not been sent to NAFDAC or any regulator. Keep the pack and receipt, and share the details through official channels if you need action.";
    ok.hidden = false;
  });

  renderRecalls(""); renderHistory(); renderReports(); renderStats(); renderDashboard(30); renderIntelligence(null);
}
