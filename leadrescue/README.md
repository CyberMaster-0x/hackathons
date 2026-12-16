# LeadRescue AI

**Answer your hottest buyers first.** LeadRescue is a mobile first web app for
Nigerian small businesses losing buyers in crowded WhatsApp and Instagram DMs.

The seller connects their WhatsApp Business number once, and every new
customer message enters LeadRescue on its own through the WhatsApp Business
API. No copying message by message, no exporting 100 chats for 100 customers.
Messages from the same buyer merge into one lead, pure greetings are ignored,
and name, product, budget, location, phone number and urgency are pulled out
as they write. Buyers rank hottest first with a ready reply.

This build is a working demo of that flow: incoming messages are a clearly
labelled simulation replayed through the same ingest path a WhatsApp Business
API webhook would feed. No WhatsApp account is connected here. Importing an
old chat export or pasting enquiries remains as a small fallback for messages
from before connecting.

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

22 tests cover connect wizard validation (Nigerian number formats,
demo verification code, phone masking), live inbox ingest (greeting skipping, same buyer merging,
rank climbing as messages arrive), WhatsApp chat export fallback import,
seller skipping, and extraction of names, Nigerian phone numbers, budgets in k,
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
- App shell with a prominent green Connect WhatsApp button in the header,
  hero, inbox card, settings and navigation. Tapping it opens a four step
  connect wizard: business name and WhatsApp number, how the real Meta
  WhatsApp Business API connection works, a clearly labelled demo
  verification code, then a demo connected state that starts the live inbox.
  Sidebar navigation on desktop, bottom tab bar on phone: Inbox, Reply
  next, Leads, Connect, Settings.
- Live demo simulation: 8 incoming messages from 6 buyers arrive on a timer,
  a greeting is ignored, one buyer messages twice and climbs the ranking,
  and Reply next ends on the hottest buyer. Open the live link with ?demo=1.

## Limits, stated honestly

- Rules can miss unusual wording. The original message stays one tap away on
  every lead so the owner can check.
- It does not connect to WhatsApp yet. The live inbox on this page is a
  simulation, labelled as such, because connecting a real number needs Meta
  WhatsApp Business API setup and a webhook backend. The wizard is a demo
  connection and says so at every step.
- Next step: connect the WhatsApp Business API webhook to the same ingest
  path the simulation uses, so real customer messages stream in, get ranked,
  and the owner approves replies before anything is promised.

## Tech

HTML, CSS and vanilla JavaScript modules. No dependencies. GitHub Pages
hosting. Designed mobile first with WCAG minded contrast, 44px tap targets,
visible focus and reduced motion support.
