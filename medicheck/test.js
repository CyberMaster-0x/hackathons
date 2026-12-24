"use strict";
/* Run: node test.js */
const { checkPack, verifyPharmacy, dashboardFor, checkUniqueCode, extractReportSignals, analyseReport, clusterReports, caseQueue, validateAiExtraction, validateAiResponse, aiEndpointIsUsable, aiFallbackState, EXAMPLES, UNIQUE_CODE_EXAMPLES, DEMO_REPORT_POOL, PATTERN_EXAMPLE_REPORT, DASHBOARD, PHARMACIES } = require("./app.js");
const today = new Date("2026-12-24T12:00:00");
let failures = 0, total = 0;
function expect(label, got, want) {
  total++;
  const ok = got === want;
  if (!ok) failures++;
  console.log((ok ? "PASS" : "FAIL") + " " + label + ": " + got + " (expected " + want + ")");
}
/* Pack verdicts */
expect("matching pack", checkPack(EXAMPLES.genuine, 0, today).verdict, "green");
expect("expiring soon example", checkPack(EXAMPLES.expiring, 0, today).verdict, "amber");
expect("expired pack", checkPack(EXAMPLES.expired, 0, today).verdict, "red");
expect("registry mismatch pack", checkPack(EXAMPLES.fake, 0, today).verdict, "red");
expect("red wording is registry mismatch not proven counterfeit", checkPack(EXAMPLES.fake, 0, today).reasons.some((r) => r.text.includes("registry mismatch") && r.text.includes("not proof")), true);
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
expect("licence only is not verified", verifyPharmacy("", "DEMO-PCN-LA-2210", "Lagos").status, "unverified");
expect("found but unverified", verifyPharmacy("Sabon Gari Chemist", "DEMO-PCN-KN-3315", "Kano").status, "unverified");
expect("unknown seller", verifyPharmacy("QuickBuy Drugs, WhatsApp seller", "", "Ibadan").status, "not-found");
expect("pharmacy steps returned", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-OY-1042", "Ibadan").steps.length >= 4, true);
/* GPT review fixes: strict pharmacy name, licence and city matching */
expect("pharmacy correct name licence city is verified", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-OY-1042", "Ibadan").status, "verified");
expect("pharmacy CityCare with Sunrise licence is unverified", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-LA-2210", "Ibadan").status, "unverified");
expect("pharmacy correct licence wrong city is unverified", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-OY-1042", "Lagos").status, "unverified");
expect("pharmacy no licence is not fully verified", verifyPharmacy("CityCare Pharmacy", "", "Ibadan").status, "unverified");
expect("pharmacy missing name is unverified", verifyPharmacy("", "DEMO-PCN-OY-1042", "Ibadan").status, "unverified");
expect("pharmacy missing licence is unverified", verifyPharmacy("CityCare Pharmacy", "", "Ibadan").status, "unverified");
expect("pharmacy missing city is unverified", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-OY-1042", "").status, "unverified");
expect("pharmacy missing all is not verified", verifyPharmacy("", "", "").status !== "verified", true);
expect("pharmacy mismatch is explained", verifyPharmacy("CityCare Pharmacy", "DEMO-PCN-LA-2210", "Ibadan").steps.some((x) => x.status === "fail" && x.text.includes("does not belong")), true);
expect("duplicate code wording says local browser", checkUniqueCode(UNIQUE_CODE_EXAMPLES.valid, 1).summary.includes("local to the current browser"), true);
expect("duplicate scan wording says another phone not detected", checkPack(EXAMPLES.genuine, 1, today).reasons.some((r) => r.text.includes("another phone are not detected")), true);
/* Dashboard scaling */
const d30 = dashboardFor(30), d7 = dashboardFor(7), d90 = dashboardFor(90);
expect("dashboard 30d scans positive", d30.scans.green + d30.scans.amber + d30.scans.red > 0, true);
expect("dashboard 7d smaller than 30d", d7.scans.green < d30.scans.green, true);
expect("dashboard 90d larger than 30d", d90.scans.green > d30.scans.green, true);
expect("dashboard categories present", d30.reportsByCategory.length, 6);
expect("dashboard hotspots present", d30.hotspots.length, 5);

/* Unique code prototype: simulated codes, not manufacturer or NAFDAC issued */
expect("unique code valid unused is green", checkUniqueCode(UNIQUE_CODE_EXAMPLES.valid, 0).verdict, "green");
expect("unique code valid second check is amber", checkUniqueCode(UNIQUE_CODE_EXAMPLES.valid, 1).verdict, "amber");
expect("unique code seeded duplicate is amber", checkUniqueCode(UNIQUE_CODE_EXAMPLES.duplicate, 0).verdict, "amber");
expect("unique code invalid is red", checkUniqueCode(UNIQUE_CODE_EXAMPLES.invalid, 0).verdict, "red");
expect("unique code malformed is red", checkUniqueCode("hello", 0).verdict, "red");
expect("unique code spaces and case normalised", checkUniqueCode(" mc-7k4p-9x2q ", 0).verdict, "green");
expect("unique code green wording is registry match", checkUniqueCode(UNIQUE_CODE_EXAMPLES.valid, 0).summary.includes("not proof"), true);
expect("pack green wording is registry match", checkPack(EXAMPLES.genuine, 0, today).title, "Green: registry match");
/* Report pattern analysis: local rules over sample reports */
const signals = extractReportSignals(PATTERN_EXAMPLE_REPORT);
expect("report extraction batch", signals.batch, "PCM-99999");
expect("report extraction location", signals.location.includes("Dugbe"), true);
expect("report extraction informal seller signal", signals.signals.includes("informal seller"), true);
const analysis = analyseReport(PATTERN_EXAMPLE_REPORT, DEMO_REPORT_POOL);
expect("report pattern same batch matches", analysis.matches.sameBatch.length, 3);
expect("report pattern risk is high", analysis.riskLevel, "High");
expect("report pattern score capped at 100", analysis.riskScore <= 100, true);
const quiet = analyseReport({ name: "Omecare Omeprazole 20mg", batch: "OME-81533", seller: "Sunrise Pharmacy, Lagos", category: "Other concern", details: "Carton looked slightly faded." }, DEMO_REPORT_POOL);
expect("quiet report scores below pattern report", quiet.riskScore < analysis.riskScore, true);
const clusters = clusterReports(DEMO_REPORT_POOL);
expect("cluster repeated batch found", clusters.repeatedBatches.some((c) => c.label === "PCM-99999" && c.count === 3), true);
expect("cluster repeated seller found", clusters.repeatedSellers.length >= 2, true);
expect("cluster repeated location found", clusters.repeatedLocations.some((c) => c.label === "Dugbe"), true);
const queue = caseQueue(DASHBOARD.recentReports, DASHBOARD.duplicateCodeAttempts);
expect("case queue total", queue.total, DASHBOARD.recentReports.length);
expect("case queue escalated", queue.counts.escalated, 1);
expect("case queue resolved", queue.counts.resolved, 1);
expect("duplicate attempts sorted", queue.duplicateAttempts[0].attempts >= queue.duplicateAttempts[1].attempts, true);
expect("pharmacy record has updated date", Boolean(PHARMACIES[0].updated && PHARMACIES[0].source), true);

/* AI Report Intelligence validation and honest fallback */
const goodAi = { medicine: "Paracare Paracetamol 500mg", batch: "PCM-99999", seller: "Roadside stall, Dugbe", location: "Dugbe, Ibadan", category: "Batch mismatch", warningIndicators: ["copied seal", "price far below normal"], summary: "Repeated unknown batch at an informal seller.", confidence: 0.86, extra: "stripped" };
expect("AI extraction valid", validateAiExtraction(goodAi).batch, "PCM-99999");
expect("AI extraction strips extra fields", validateAiExtraction(goodAi).extra, undefined);
expect("AI extraction missing field fails", validateAiExtraction({ ...goodAi, batch: 123 }), null);
expect("AI extraction bad indicators fail", validateAiExtraction({ ...goodAi, warningIndicators: "seal" }), null);
expect("AI extraction confidence clamped", validateAiExtraction({ ...goodAi, confidence: 4 }).confidence, 1);
expect("AI response valid", validateAiResponse({ source: "gemini", model: "gemini-2.5-flash", extraction: goodAi }).humanReviewRequired, true);
expect("AI response wrong source fails", validateAiResponse({ source: "local", extraction: goodAi }), null);
expect("AI endpoint https usable", aiEndpointIsUsable("https://medicheck-ai.example.workers.dev/analyse"), true);
expect("AI endpoint http public rejected", aiEndpointIsUsable("http://example.com/analyse"), false);
expect("AI fallback labelled unavailable", aiFallbackState("", "").label, "AI unavailable: local rules only");
if (failures) { console.error(failures + " of " + total + " test(s) failed"); process.exit(1); }
console.log("All " + total + " MediCheck logic tests passed. These are logic and validation tests, not end to end AI integration tests.");
