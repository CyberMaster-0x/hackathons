# Dev Winter of Creativity submission draft

Do not submit until Joseph approves. Deadline 17 December 2026, 11:00pm Lagos.

## Project name

LeadRescue AI

## Tagline

Answer your hottest buyers first.

## Domain

Artificial Intelligence and Machine Learning, with Software Development and
Productivity. Nigerian small business sales.

## Links

- Live project: https://cybermaster-0x.github.io/hackathons/leadrescue/
- Source code: https://github.com/CyberMaster-0x/hackathons/tree/main/leadrescue
- Screenshots: screenshots/01-mobile.png, screenshots/02-desktop.png,
  screenshots/03-leads.png and screenshots/04-connect-wizard.png in the project folder.

## Problem

Nigerian sellers get enquiries across WhatsApp and Instagram all day. The
messages pile up unread. A buyer ready to pay today sits under ten people
just checking prices, and by the time the seller replies, the buyer has
bought from someone else. Missed DMs mean lost sales, and small businesses
feel every one.

## Solution

LeadRescue AI is a live inbox for sellers. The seller connects their WhatsApp
Business number once, and every new customer message enters LeadRescue on its
own through the WhatsApp Business API. No copying message by message, and no
exporting 100 chats for 100 customers, which is what chat export tools force.
Messages from the same buyer merge into one lead, pure greetings are ignored
until the buyer asks for something, and name, product, budget, location, phone
number and urgency are extracted as they write. Buyers rank hottest first with
reasons shown in the open and a ready reply, and a dashboard shows buyers in
the inbox, hot leads, contacted leads and budget on the table.

The submitted build demonstrates this with a clearly labelled live simulation:
customer messages arrive on a timer through the same ingest path a WhatsApp
Business API webhook would feed, get ranked in real time, and the seller
replies in order. No WhatsApp account is connected in the demo, and the app
says so plainly.

## Key features

- Connect WhatsApp wizard: a big green Connect WhatsApp button in the header, hero and app navigation opens a four step wizard, business name and number, how the real Meta API connection works, demo verification code, demo connected state, then the live inbox starts. Labelled demo at every step, no fake connection claim.
- App shell navigation: sidebar on desktop, bottom tab bar on phone, Inbox, Reply next, Leads, Connect and Settings, with a proper footer.
- Connect once live inbox: in the real product the WhatsApp Business API streams every new customer message in automatically. The demo simulates that stream, labelled honestly, with messages arriving and ranking in real time.
- Same buyer merging: follow up messages update the one lead and its rank climbs as they share budget, location and phone number. Pure greetings are ignored.
- Old chat fallback: import one exported chat or paste enquiries from before connecting, into the same ranked list.
- Nigerian aware extraction: budgets like ₦9.5m and 25k, phone numbers in
  local and +234 formats, cities and districts from Kano to Ikeja and Wuse,
  products from cars and GPS trackers to ankara and iPhones.
- Transparent scoring. Ready to pay, wants inspection, left a phone number
  and needs it today add points. Just browsing removes points. Every score
  lists its exact reasons.
- Hot, warm and cold bands with filters, so the seller answers in the right
  order.
- Reply next on WhatsApp: one tap opens WhatsApp to the hottest uncontacted buyer with the reply prefilled, marks them contacted, and the next buyer moves up. Buyers with no phone number get the reply copied instead.
- Human sounding reply and follow up drafts using the buyer name, product,
  budget and location. The owner edits and sends. Nothing is auto sent.
- Mark contacted, mark done, delete. Leads save on the device only.
- Demo enquiries built in, so judges can test in seconds.

## How it is built

HTML, CSS and vanilla JavaScript, no backend and no dependencies, hosted on
GitHub Pages. Extraction, scoring and live ingest live in a tested logic module with 22
passing tests. Mobile first design with large tap targets, visible focus,
reduced motion support and strong contrast.

## Honest limits and next step

The ranking uses transparent rules on the device, not a cloud model. That is
a deliberate choice for privacy and explainability, and the app states it
plainly. Rules can miss unusual wording, so the original message stays
visible on every lead. The demo simulates incoming messages because connecting
a real number needs a WhatsApp Business API account. The next step is wiring
that API webhook to the same ingest path, so real enquiries stream in and get
qualified as they arrive, with human approval before any promise, price or
payment step.

## Who it serves

Car dealers, tracker and CCTV sellers, fashion and beauty sellers, phone
shops and any small business whose customers arrive by DM. It was shaped by
real Nigerian seller pain: crowded inboxes, delayed replies and buyers
redirected between platforms.

## Built by

Joseph Olaniyi, LAUTECH Cybersecurity student, Nigeria. AI automation and
security automation builder.
