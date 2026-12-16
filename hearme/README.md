# HearMe

**See the sounds around you.** HearMe is a web app for deaf and hard of
hearing people who can see. The phone listens through the microphone and
turns important sounds into big flashing text with different vibration
patterns: DOOR, ALARM, BABY CRYING, YOUR NAME, LOUD SOUND.

Built for Hack4Service: AccessHack (accessibility and inclusion), deadline
18 December 2026, 11:00pm Lagos.

## Run it

Static site, no build step. The YAMNet sound model loads lazily from CDN
(about 4 MB, one time) when listening starts; pattern detection works
without it and if the download fails.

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

- Alerts suggest the type of sound first, for example "Possible doorbell",
  with confidence second. A live "Hearing:" line shows the current best
  guess while listening.
- Google's YAMNet audio model (MediaPipe Tasks Audio, on device) names the
  sound from 521 AudioSet labels: doorbell, knock, smoke alarm, baby cry,
  speech and more. `logic.js` maps those labels to HearMe alerts.
- Backup pattern detection scores the same types from spectral features:
  loudness, pitch, band energy, tonality, flatness, burst repetition, pitch
  movement and duration over a 1 to 2 second window, with an adaptive room
  noise floor. Repeating high beeps suggest an alarm, two tonal mid pitch
  bursts a doorbell, low thumps a knock, a sustained wailing pitch a baby,
  speech band bursts a voice.
- Alerts show huge text, flash the screen (can be turned off), vibrate in a
  pattern per alert type, and are saved to an on-device history.
- Demo buttons simulate Doorbell, Alarm, Baby crying and Your name so every
  alert can be seen and felt without making noise.
- The "I need help" button prepares a message with the user's name and GPS
  location, explaining they are deaf / hard of hearing and asking for a text
  reply. It can be sent by SMS, shared, or copied.
- Settings: sensitivity 1 to 10 (default 9, exponential threshold from
  0.140 RMS at 1 down to 0.004 at 10, applied live while listening, with
  the current threshold, room noise floor and level shown on screen),
  flash on/off, vibration on/off, name and
  family phone number. Stored only in localStorage on the device.

## Design

A signal board for sound: calm deep ink ground, signal yellow reserved for
listening and the main action, red only for alarm and help. IBM Plex Sans
for words and IBM Plex Mono for state and times, chosen for their
instrument panel character and tabular figures. The app has five views
(Listen, Try alerts, History, Help, Settings) with a side rail on desktop
and a bottom tab bar on phones. Listening shows a live sound wave and
level meter; an alert takes over the whole screen with the sound named in
huge text. Deep links work for demos: `#try`, `#history`, `#help`,
`#settings`, `#demo-alarm`, `#demo-doorbell`, `#demo-baby`, `#demo-name`.

## Privacy

Audio is analysed in the browser and never recorded, stored or uploaded.
There is no backend, no account and no tracking. Location is only read when
the user taps "I need help", and only placed in the message they choose to
send.

## Honest limits

- YAMNet is trained sound recognition, but its scores are not calibrated
  probabilities and it can still confuse similar sounds, so alerts say
  "possible" and show a confidence level plus the model's own label. It
  cannot recognise a specific person's name; speech alerts as possible
  voice calling. Personal sound training for the user's own doorbell would
  be the next step.
- The page must stay open in front with the screen on. If the user leaves
  the page, switches apps, or locks the phone, the browser stops microphone
  analysis, so this web version cannot listen in the background. While
  listening, HearMe requests a Screen Wake Lock where the browser supports
  it, and asks again when the page becomes visible. Background listening
  would need a native phone app.
- It is a prototype, not a certified safety device. It must not replace
  proper fire alarms, including visual/vibrating alarm systems.

## Tech stack

HTML, CSS, vanilla JavaScript (ES modules), Web Audio API, MediaPipe Tasks
Audio with YAMNet (CDN, on device), Screen Wake Lock API, Vibration API,
Geolocation API, Web Share API, localStorage. Node's built in test runner.
