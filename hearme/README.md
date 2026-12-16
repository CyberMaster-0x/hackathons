# HearMe

**See the sounds around you.** HearMe is a web app for deaf and hard of
hearing people who can see. The phone listens through the microphone and
turns important sounds into big flashing text with different vibration
patterns: DOOR, ALARM, BABY CRYING, YOUR NAME, LOUD SOUND.

Built for Hack4Service: AccessHack (accessibility and inclusion), deadline
18 December 2026, 11:00pm Lagos.

## Run it

Static site, no build step, no dependencies.

```bash
cd workspace/hackathons/hearme
python3 -m http.server 8000
# open http://localhost:8000
```

Microphone access needs HTTPS or localhost. Vibration works on most Android
phones; iPhones do not support web vibration, so the flashing screen carries
the alert there.

## Test

```bash
node --test tests/logic.test.js
```

## How it works

- Web Audio API analyses the microphone live on the device: loudness (RMS),
  strongest pitch, share of high frequency energy, burst repetition and
  duration.
- `logic.js` classifies those features with a transparent heuristic:
  repeating high pitched beeps suggest an alarm, two mid pitch bursts suggest
  a doorbell, a sustained mid pitch sound may be a baby crying, very loud
  sounds always alert.
- Alerts show huge text, flash the screen (can be turned off), vibrate in a
  pattern per alert type, and are saved to an on-device history.
- Demo buttons simulate Doorbell, Alarm, Baby crying and Your name so every
  alert can be seen and felt without making noise.
- The "I need help" button prepares a message with the user's name and GPS
  location, explaining they are deaf / hard of hearing and asking for a text
  reply. It can be sent by SMS, shared, or copied.
- Settings: sensitivity 1 to 10, flash on/off, vibration on/off, name and
  family phone number. Stored only in localStorage on the device.

## Privacy

Audio is analysed in the browser and never recorded, stored or uploaded.
There is no backend, no account and no tracking. Location is only read when
the user taps "I need help", and only placed in the message they choose to
send.

## Honest limits

- This is not trained sound recognition. Simple signal features cannot
  reliably tell a baby from a cat or a doorbell from a phone tone, so alerts
  say "possible" and show a confidence level. A production version would use
  an on-device audio classification model (for example YAMNet) and personal
  sound training for the user's own doorbell and name.
- The page must stay open in front with the screen on. If the user leaves
  the page, switches apps, or locks the phone, the browser stops microphone
  analysis, so this web version cannot listen in the background. While
  listening, HearMe requests a Screen Wake Lock where the browser supports
  it, and asks again when the page becomes visible. Background listening
  would need a native phone app.
- It is a prototype, not a certified safety device. It must not replace
  proper fire alarms, including visual/vibrating alarm systems.

## Tech stack

HTML, CSS, vanilla JavaScript (ES modules), Web Audio API, Screen Wake Lock
API, Vibration API, Geolocation API, Web Share API, localStorage. Node's
built in test runner.
