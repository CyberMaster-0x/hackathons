# Hack4Service: AccessHack — submission draft (paste ready)

## Project name
HearMe

## Tagline
See the sounds around you: big flashing alerts and vibration for deaf and hard of hearing people.

## Project link
https://cybermaster-0x.github.io/hackathons/hearme/

## Source code
https://github.com/CyberMaster-0x/hackathons/tree/main/hearme

## Description

A deaf person alone at home can miss the doorbell, a baby crying, a fire
alarm, or someone calling their name. HearMe turns the phone they already
own into their ears.

HearMe listens through the microphone and analyses sound live on the device.
When it detects an important sound, it flashes the screen, vibrates in a
different pattern for each alert type, and shows huge text that can be read
across the room: DOOR, ALARM, BABY CRYING, YOUR NAME, LOUD SOUND. Every alert
is saved in a history, so the user can check what happened while they were in
another room.

It also has a one tap "I need help" button that prepares a message with the
user's name and GPS location, explaining that they are deaf / hard of hearing
and asking people to reply by text. The message can be sent by SMS to a
family member, shared, or copied.

Privacy is built in: audio is analysed in the browser and never recorded or
uploaded. There is no account, no backend and no tracking. Settings and
history stay in localStorage on the device.

We are honest about the limits: HearMe uses transparent signal heuristics
(loudness, pitch, repetition, duration), not trained sound recognition, so
alerts say "possible" with a confidence level. Demo buttons simulate each
alert so judges can see and feel the experience without making noise. The
web page must stay open in front with the screen on, because browsers stop
the microphone in the background; HearMe requests a Screen Wake Lock while
listening where supported. Background listening would need a native phone
app. A production version would also add an on-device audio model and
personal training for the user's own doorbell and name.

HearMe supports SDG 3 (Good Health and Well-being), SDG 10 (Reduced
Inequalities) and SDG 11 (Sustainable Cities and Communities) by giving deaf
people more safety and independence at home, with no special hardware.

## Intended audience
Deaf and hard of hearing people who can see, especially those living alone,
parents of babies, and elderly people with hearing loss.

## Tech stack
HTML, CSS, vanilla JavaScript, Web Audio API, Screen Wake Lock API,
Vibration API, Geolocation API, Web Share API, localStorage. 15 automated
tests for the detection logic.

## Screenshots (at least 3)
See DEMO_SCRIPT.md screenshot plan.

## Demo video (optional, 1 to 5 minutes)
See DEMO_SCRIPT.md.
