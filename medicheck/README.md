# MediCheck

**Check before you swallow.**

MediCheck is a working web app built for SLAY HACKS. A patient, parent or pharmacist enters the details printed on a medicine pack, and MediCheck checks them for warning signs before the medicine is used. The answer is one clear traffic light. Green means a registry match. It does not prove a pack is genuine. Amber means pause and verify. Red means do not use this pack. The same checks also feed a regulator dashboard, so, in a full version with reports routed to a regulator partner, patient checks could become safety signals that reveal suspicious medicine patterns early. In this prototype, checks and saved reports stay in the browser and dashboard records are samples. The one exception is AI analysis: choosing Analyse report with AI sends the report details entered to a secure Cloudflare Worker, which forwards them to Google Gemini for structured extraction. Reports are not sent to NAFDAC. Do not enter personal identifying information or sensitive medical details.

Built by [Joseph Olaniyi](https://www.linkedin.com/in/-josepholaniyi/)

## The problem

Fake, expired and recalled medicines are a real danger. The warning signs are often printed on the pack itself. The expiry date has passed. The batch number does not belong to that product. The registration number does not match. The batch has been recalled. Printed details or a code may have been copied onto other packs. The seller is not a registered pharmacy. Most people have no quick way to check these signs at the point of buying, especially outside a registered pharmacy.

MediCheck turns those checks into one simple flow that works on a phone, in plain language, in under a minute. It also shows the other side of the system. In a production system, when many people check packs and reports are routed to a regulator, reviewers could see which batches, categories and areas need attention first. This demo does not transmit reports to NAFDAC.

## What the app does

### For the person holding the pack

- Enter a medicine pack by hand. Medicine name, batch number, expiry date, registration number and seller.
- Simulated barcode scan. The scan button opens a camera style frame with corner guides, an animated scan line, stage labels and a progress bar, then fills in the pack and runs the check. It can be cancelled, and it speeds up when the device asks for reduced motion.
- One tap example packs. Matching, expiring soon, expired, registry mismatch and recalled packs fill the form and run the check immediately, so anyone can see how each result works without typing.
- Traffic light result with reasons. Every check is listed as a pass, a warning or a failure, so the verdict is never a mystery. A short "what to do next" section follows every result.
- Expiry checks. Expired packs are red. Packs expiring within 90 days are amber.
- Recall list. A searchable list of recalled batches with severity labels. A recalled batch is red at once, even if the expiry date looks fine.
- Batch and registration matching. If the batch and the registration number do not belong together, or the batch is unknown for that medicine, the result is red. A registry match also shows the maker, pack size and a typical demo price, because a price far below normal is another warning sign.
- Duplicate scan warning. Checking the same batch and registration again in the same browser raises an amber warning. Three or more earlier checks in this browser make it red. Duplicate history is local to the current browser in this demo, so the same details checked on another phone would not be detected here. A production version would need a shared secure verification service.
- Seller risk warning. A roadside stall or a seller with no receipt raises a warning. A seller that matches the verified demo directory is recorded as a positive sign. A pharmacy that is not in the directory is amber, with a prompt to verify it.
- Report a suspected fake. The report form is filled in from the last checked pack. Reports are saved only in this browser with a local reference number, for example MC-2026-1432. They are not sent to NAFDAC or any regulator in this prototype.
- Check history and counts. Past checks are saved in the browser with localStorage, shown with their verdict, and can be tapped to run again. Counts for green, amber and red are shown at the top.
- Copy result. The full verdict and reasons can be copied as plain text to share with family or a pharmacist.

### Unique pack code prototype

In a full version, each pack would carry its own code under a scratch panel or inside a QR code, issued by the manufacturer. MediCheck now prototypes that check. A valid code that has not been checked before is green. A code that was checked before is amber, because that can mean the same pack was checked again or one code was copied onto other packs. A code the registry does not know is red.

Demo codes to try:

- Valid and unused: `MC-7K4P-9X2Q`. Green on the first check. Check it again in this browser and it turns amber, because this browser remembers codes checked here. A check on another phone would not be detected in this demo. A reset button forgets codes checked on the device, so the demo can be repeated.
- Already checked in the demo story: `MC-3R8T-1B6N`. Amber duplicate warning straight away.
- Invalid: `MC-9ZZZ-9999`. Red, because the registry does not know it.

These codes are simulated. They were invented for this hackathon and were not issued by a manufacturer or by NAFDAC. No server is contacted. Green means a registry match and no earlier check in this browser. It does not prove the physical pack is genuine. A production version would need manufacturer issued codes and a secure server check, so a copied code would warn wherever it was reused. Duplicate detection in this prototype is device specific and local to the current browser.

### Pharmacy verification

- Check a pharmacy or seller by name, licence number and city. Verified status requires the name, licence number and city to all be supplied and to match the same verified directory record. A licence belonging to another pharmacy, a wrong city, or missing name, licence or city returns not fully verified. Licence only verification is not allowed, with the mismatch explained step by step.
- Three one tap examples show the three states clearly. CityCare Pharmacy in Ibadan is verified. Sabon Gari Chemist in Kano is found but not verified. A WhatsApp seller is not in the directory at all.
- The demo directory covers Ibadan, Lagos, Abuja, Kano and Port Harcourt, with sample DEMO licence numbers. A seller missing from the list is unverified in MediCheck, not proven illegal, and the app says so.

### Regulator dashboard

- Headline figures for pack scans, suspected reports, red result rate and active recalls, with a 7, 30 or 90 day time window that rescales the demo data.
- Scans by result as an inline SVG donut chart, with a legend and percentages.
- Reports by category as a bar chart, showing that batch and registration mismatch is the most common warning sign in the sample.
- Risk hotspots with a demo risk score and report count per area, clearly labelled as sample data and not an official warning about any area.
- Recall alerts and a table of recent suspected medicine reports with reference numbers and review status. The case queue, duplicate attempts and audit history are sample workflow records, not live regulator cases. A report saved in the prototype is analysed locally and does not automatically become a regulator case.
- Every dashboard figure is labelled as demo sample data, in the section heading, under the headline figures, and on the reports table.

### Report intelligence prototype

Saving a report now runs a demo pattern analysis, and the regulator dashboard shows the same analysis with repeated pattern clusters. The analysis extracts structured signals for product, batch, seller, location, category and detail clues such as seal, spelling, colour and price. It then compares those signals with earlier demo reports and surfaces repeated batches, repeated sellers and repeated locations, with a risk score from 0 to 100 and a plain language risk summary for human review.

A one tap pattern example report is provided. It uses batch PCM-99999 from a roadside stall at Dugbe in Ibadan, which already appears in earlier demo reports, so the repeated pattern warning and high review priority are easy to see.

AI Report Intelligence is built as a separate layer. The frontend calls a secure Cloudflare Worker endpoint in `worker/`. The Worker holds the Gemini API key as a server secret, asks Gemini for structured JSON extraction of medicine, batch, seller, location, category, warning indicators, summary and confidence, validates that JSON, and returns it to the page. The deterministic rules engine then scores repeated patterns separately, and a human reviewer decides. No model API key is in frontend code or GitHub. The live page is connected to https://medicheck-ai.joolaniyi1.workers.dev/analyse . If AI is unavailable, it labels AI unavailable and falls back to transparent local rules over sample reports. It never fakes an AI result. The local rules analysis does not use live NAFDAC data. The score is a prompt for human review, not proof against any seller. A production version could use a trained model on real regulator reports, with human review before any action. What this prototype proves is the flow: structured extraction, pattern matching across reports, and a risk summary a reviewer can act on.

### Accessibility and design

- Skip link, labelled form fields with help text, live regions for results and scan progress, a progress bar with proper values, and screen reader text for pass, warning and failure icons.
- Visible focus states, full keyboard use, large tap targets, and colour never used as the only signal. Every traffic light result also has a written title and reasons.
- Reduced motion is respected. Animations stop, smooth scrolling turns off, and the simulated scan runs faster.
- No external fonts, libraries or chart services. The charts are inline SVG and CSS bars, so the app works offline and nothing can break because a content delivery network is down.

The regulator dashboard also shows a case queue with pending, under review, escalated and resolved sample workflow cases, repeated unique code attempts, and a sample audit history of reviewer actions. Pharmacy results show the demo record status, last updated date and data source, and unverified sellers are shown differently from verified records.

## Honest limits

MediCheck does not diagnose illness. It does not prescribe medicine. It does not replace NAFDAC, a registered pharmacist or a doctor.

A green result does not prove a pack is genuine. It means the printed details match the registry the app checked against. The seal, spelling and print quality still need a human eye.

The unique pack codes are simulated and were not issued by a manufacturer or by NAFDAC. Duplicate history is local to the current browser, so checks on another phone are not detected in this demo. Reports are analysed locally and are not transmitted to NAFDAC. The dashboard case queue and audit history are sample workflow records. AI extraction runs through the secure Cloudflare Worker in `worker/` deployed with a Gemini secret. If AI is unavailable, the page labels AI unavailable and uses transparent local rules over sample reports. No model API key is exposed in the browser or GitHub.

This hackathon version uses a small demo registry, a sample pharmacy directory, a sample recall list and sample dashboard figures. The medicine names are generic, the registration numbers follow a DEMO-04 pattern, the licence numbers follow a DEMO-PCN pattern, and the prices and locations are plausible examples. None of it is a live NAFDAC database or live regulator data. History and saved reports stay in the browser on the device. Choosing Analyse report with AI is the exception: it sends the report details entered to a secure Cloudflare Worker, which forwards them to Google Gemini for structured extraction. Reports are not sent to NAFDAC. Do not enter personal identifying information or sensitive medical details.

## How to run it

No build step and no dependencies. Open `index.html` in a browser, or serve the folder.

```bash
cd slay-medicheck
python3 -m http.server 8000
# then open http://localhost:8000
```

Run the logic tests with Node.

```bash
node --check app.js
node test.js
```

The test suite has 68 logic and validation tests. These are not end to end AI integration tests; they do not prove the deployed Worker, Gemini secret, structured JSON and frontend rendering together in one automated run. It covers every traffic light verdict, the duplicate scan warning, name and registration mismatch, unverified and roadside sellers, the three pharmacy verification states, dashboard scaling across the 7, 30 and 90 day windows, the unique code prototype in its green, amber and red states, and report signal extraction, pattern matching, risk scoring and repeated pattern clusters.

## How the verdict is decided

The checking logic lives in `checkPack()` in `app.js`. The unique code prototype lives in `checkUniqueCode()`. Report signal extraction, pattern analysis and clustering live in `extractReportSignals()`, `analyseReport()` and `clusterReports()`. Pharmacy verification lives in `verifyPharmacy()`, and dashboard scaling lives in `dashboardFor()`, and case queue counts live in `caseQueue()`. All three are kept separate from the page so they can be tested in Node with a fixed date. Each rule adds a reason and can raise the verdict from green to amber, or from amber to red. The worst warning always wins, because with medicine, one serious problem is enough to stop.

| Check | Amber when | Red when |
| --- | --- | --- |
| Recall list | never | the batch is recalled |
| Expiry | 90 days or less left | expiry month has passed |
| Batch and registration | medicine not in the registry | mismatch, unknown batch, or name mismatch |
| Duplicate scans | checked once or twice before | checked three or more times before |
| Seller | no seller, unknown seller, unverified seller, or informal seller | never on its own |
| Unique code prototype | code was checked before | code unknown or format not recognised |

## Files

- `index.html`: the page structure and content, including the pharmacy verification and regulator dashboard sections.
- `styles.css`: the design. Mobile responsive, accessible focus and contrast, reduced motion support, no external fonts or libraries, works offline.
- `app.js`: the demo registry, recall list, pharmacy directory, dashboard sample data, example packs, checking logic, charts and page behaviour.
- `test.js`: 68 Node logic and validation tests (not end to end AI integration tests) covering the verdict paths, unique code prototype, report pattern analysis, pharmacy verification and dashboard scaling, case queue counts, duplicate code attempts and pharmacy record source details.
- `DEMO_SCRIPT.md`: the two to three minute demo script.
- `worker/`: Cloudflare Worker for AI Report Intelligence. Deploy it and set `GEMINI_API_KEY` as a Worker secret. Never put the key in code.
- `screenshots/`: desktop and mobile screenshots, including the scan simulation, pharmacy verification and regulator dashboard.

## What a full version would add

A live connection to the regulator database, manufacturer issued unique codes checked on a secure server, real camera barcode and QR scanning, a shared duplicate scan signal across devices so cloned codes are spotted across towns, seller verification against the real register of pharmacies, report routing to the regulator with photo evidence, human review, and a live dashboard fed by real checks and reports. The flow in this demo is the same flow those features would plug into.

## AI disclosure

AI tools were used to help build this project, including writing and testing code and drafting documentation. The idea, the product decisions and the final review are by Joseph Olaniyi. All medicine, batch, registration, pharmacy, recall, unique code, report and dashboard data in this demo is sample data created for the hackathon. AI extraction runs through a secure Cloudflare Worker holding the Gemini key server side. If AI is unavailable, the page labels AI unavailable and falls back to local rules. No AI model API key is placed in browser code. No real patient data is used anywhere in the app.

## Credit

Built by [Joseph Olaniyi](https://www.linkedin.com/in/-josepholaniyi/)

MediCheck. Check before you swallow.

Built by [Joseph Olaniyi](https://www.linkedin.com/in/-josepholaniyi/)

SLAY HACKS demo. Sample registry, pharmacy, unique code and dashboard data. No diagnosis, no prescription.
