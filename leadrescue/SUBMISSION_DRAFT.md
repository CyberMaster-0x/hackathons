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
  screenshots/03-leads.png in the project folder.

## Problem

Nigerian sellers get enquiries across WhatsApp and Instagram all day. The
messages pile up unread. A buyer ready to pay today sits under ten people
just checking prices, and by the time the seller replies, the buyer has
bought from someone else. Missed DMs mean lost sales, and small businesses
feel every one.

## Solution

LeadRescue AI turns a pile of messy enquiries into a ranked call list.
The seller exports a WhatsApp chat once and uploads the text file, so there is
no copying message by message. LeadRescue groups each buyer messages together,
skips the seller own replies and pure greetings, and extracts the
buyer name, product, budget, location, phone number and urgency, scores each
lead with reasons shown in the open, and writes a ready reply and a follow up
for one tap copying. A dashboard shows leads rescued, hot leads, contacted
leads and the total budget on the table.

## Key features

- WhatsApp chat import: export the chat once, upload the text file, and every buyer becomes one ranked lead. Seller replies and pure greetings are skipped. No copying message by message.
- Paste many WhatsApp or Instagram enquiries at once, separated by blank lines.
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
GitHub Pages. Extraction and scoring live in a tested logic module with 16
passing tests. Mobile first design with large tap targets, visible focus,
reduced motion support and strong contrast.

## Honest limits and next step

The ranking uses transparent rules on the device, not a cloud model. That is
a deliberate choice for privacy and explainability, and the app states it
plainly. Rules can miss unusual wording, so the original message stays
visible on every lead. The next step is a connected assistant inside WhatsApp
that qualifies enquiries as they arrive and sends the owner a clean summary,
with human approval before any promise, price or payment step.

## Who it serves

Car dealers, tracker and CCTV sellers, fashion and beauty sellers, phone
shops and any small business whose customers arrive by DM. It was shaped by
real Nigerian seller pain: crowded inboxes, delayed replies and buyers
redirected between platforms.

## Built by

Joseph Olaniyi, LAUTECH Cybersecurity student, Nigeria. AI automation and
security automation builder.
