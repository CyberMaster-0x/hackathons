# LeadRescue AI

**Answer your hottest buyers first.** LeadRescue is a mobile first web app for
Nigerian small businesses losing buyers in crowded WhatsApp and Instagram DMs.

Export a WhatsApp chat once and upload the text file, or paste enquiries.
LeadRescue groups each buyer messages together, skips the seller own replies,
and pulls out the buyer name, product,
budget, location, phone number and urgency, ranks who is ready to pay, and
writes a human reply plus a follow up you can copy in one tap.

Built for Dev Winter of Creativity, deadline 17 December 2026, 11:00pm Lagos.

Live: https://cybermaster-0x.github.io/hackathons/leadrescue/
Source: https://github.com/CyberMaster-0x/hackathons/tree/main/leadrescue

## Run it

Static site, no build step, no backend.

```bash
cd workspace/hackathons/leadrescue
python3 -m http.server 8000
# open http://localhost:8000
```

## Test

```bash
node --test tests/logic.test.js
```

16 tests cover WhatsApp chat export import, seller and greeting skipping, and extraction of names, Nigerian phone numbers, budgets in k,
million and plain naira, districts like Ikeja and Wuse, urgency, ranking,
reply and follow up wording, and the dashboard summary.

## How it works

- Transparent rule based extraction in `logic.js`. No cloud model, no upload,
  nothing leaves the device. The app says this plainly instead of claiming
  magic AI.
- Scoring signals a seller recognises: ready to pay, wants inspection,
  asking delivery, gave a budget, left a phone number, needs it today.
  Just browsing takes points away. Every lead shows the exact reasons and
  points behind its rank.
- Bands: hot 65 and above, warm 40 to 64, cold under 40.
- Reply next on WhatsApp button: opens WhatsApp to the hottest uncontacted
  buyer with the reply prefilled (wa.me link), marks them contacted, and the
  next buyer moves up. No phone number means the reply is copied instead.
- Replies and follow ups are drafts. The owner copies, edits and sends.
  Negotiation, inspection and payment stay with the owner.
- Leads and business name save in localStorage on the device only.
- Demo enquiries cover a Kano car buyer, an urgent Lagos GPS tracker buyer,
  an Ibadan fashion buyer, a phone buyer, a browsing enquiry and an Abuja
  CCTV buyer.

## Limits, stated honestly

- Rules can miss unusual wording. The original message stays one tap away on
  every lead so the owner can check.
- It does not connect to WhatsApp or Instagram yet. Input is a WhatsApp chat export upload or pasted enquiries.
- Next step: a connected assistant that captures enquiries inside WhatsApp,
  qualifies them, and sends the owner a clean lead summary, with human
  approval before anything is promised.

## Tech

HTML, CSS and vanilla JavaScript modules. No dependencies. GitHub Pages
hosting. Designed mobile first with WCAG minded contrast, 44px tap targets,
visible focus and reduced motion support.
