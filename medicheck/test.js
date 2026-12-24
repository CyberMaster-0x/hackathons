"use strict";
/* Run: node test.js */
const { checkPack, verifyPharmacy, dashboardFor, EXAMPLES } = require("./app.js");
const today = new Date("2026-12-24T12:00:00");
let failures = 0, total = 0;
function expect(label, got, want) {
  total++;
  const ok = got === want;
  if (!ok) failures++;
  console.log((ok ? "PASS" : "FAIL") + " " + label + ": " + got + " (expected " + want + ")");
}
/* Pack verdicts */
expect("genuine pack", checkPack(EXAMPLES.genuine, 0, today).verdict, "green");
expect("expiring soon example", checkPack(EXAMPLES.expiring, 0, today).verdict, "amber");
expect("expired pack", checkPack(EXAMPLES.expired, 0, today).verdict, "red");
expect("fake batch", checkPack(EXAMPLES.fake, 0, today).verdict, "red");
expect("recalled pack", checkPack(EXAMPLES.recalled, 0, today).verdict, "red");
expect("duplicate scan x1", checkPack(EXAMPLES.genuine, 1, today).verdict, "amber");
expect("duplicate scan x3", checkPack(EXAMPLES.genuine, 3, today).verdict, "red");
expect("unknown medicine", checkPack({ name: "Mystery Syrup", batch: "X-1", expiry: "2028-01", reg: "ZZ-1", seller: "" }, 0, today).verdict, "amber");
expect("registration mismatch", checkPack({ ...EXAMPLES.genuine, reg: "DEMO-04-4410" }, 0, today).verdict, "red");
expect("name mismatch", checkPack({ ...EXAMPLES.genuine, name: "Vitacare Vitamin C 1000mg" }, 0, today).verdict, "red");
expect("unverified pharmacy seller is amber", checkPack({ ...EXAMPLES.genuine, seller: "Random Pharmacy, Ibadan" }, 0, today).verdict, "amber");
expect("unverified directory seller is amber", checkPack({ ...EXAMPLES.genuine, seller: "Sabon Gari Chemist, Kano" }, 0, today).verdict, "amber");
expect("roadside seller is amber, not red alone", checkPack({ ...EXAMPLES.genuine, seller: "Roadside stall, no receipt" }, 0, today).verdict, "amber");
/* Pharmacy verification */
expect("verified pharmacy", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-OY-1042", "Ibadan").status, "verified");
expect("verified by licence only", verifyPharmacy("", "DEMO-PCN-LA-2210", "Lagos").status, "verified");
expect("found but unverified", verifyPharmacy("Sabon Gari Chemist", "DEMO-PCN-KN-3315", "Kano").status, "unverified");
expect("unknown seller", verifyPharmacy("QuickBuy Drugs, WhatsApp seller", "", "Ibadan").status, "not-found");
expect("pharmacy steps returned", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-OY-1042", "Ibadan").steps.length >= 4, true);
/* Dashboard scaling */
const d30 = dashboardFor(30), d7 = dashboardFor(7), d90 = dashboardFor(90);
expect("dashboard 30d scans positive", d30.scans.green + d30.scans.amber + d30.scans.red > 0, true);
expect("dashboard 7d smaller than 30d", d7.scans.green < d30.scans.green, true);
expect("dashboard 90d larger than 30d", d90.scans.green > d30.scans.green, true);
expect("dashboard categories present", d30.reportsByCategory.length, 6);
expect("dashboard hotspots present", d30.hotspots.length, 5);
if (failures) { console.error(failures + " of " + total + " test(s) failed"); process.exit(1); }
console.log("All " + total + " MediCheck logic tests passed.");
