# PhysicsLab

**See physics move.** PhysicsLab is a free interactive physics lab for
students whose schools have no working laboratory. Instead of copying
formulas from a chalkboard, you pick a topic from the dashboard, change
the numbers and watch the motion, graphs and results answer instantly.

Built for STEM For Tomorrow (Mathematics and Physics track), deadline
19 December 2026, about 8:59am Lagos.

Live: https://cybermaster-0x.github.io/hackathons/physicslab/

## Run it

Static site, no build step, no dependencies, works offline after first load.

```bash
cd workspace/hackathons/physicslab
python3 -m http.server 8000
# open http://localhost:8000
```

## Test

```bash
node --test tests/logic.test.js
```

25 tests cover the projectile maths (range formula, 45 degree optimum,
symmetry, Moon gravity, launch height, trajectory points, best angle),
challenge scoring, series and parallel circuits, Ohm's law, the open
switch, wave speed v = fλ and period, the lens equation (real, virtual
and at focus cases), the ideal gas law PV = nRT, input clamping and the
plain English explanations.

## What is inside

**Projectile motion.** Sliders for launch angle, speed and tower height,
gravity chips for Earth, Moon, Mars and Jupiter, a predicted dashed arc with
peak marker, animated launch with trail and live x/y/t readout, slow motion,
and live stats for range, peak height, flight time and best angle. The
target challenge plants a flag at a random distance and scores each landing,
so students discover the speed squared rule by playing.

**Electric circuit.** Battery voltage and two resistor sliders, series or
parallel connection, a working switch, animated charge dots whose speed
follows the current, glowing bulbs sized by real power, per branch voltage,
current and power readouts, and a live I = V / R readout on the bench.

**Dashboard topic picker.** The app opens on a dashboard, not a landing
page: five topic cards (projectile, circuits, waves, optics,
thermodynamics) plus a formula sheet card, an exploration progress bar
that fills as topics are opened, and each card opens its bench below.

**Waves.** Frequency, amplitude and wave speed sliders drive a travelling
sine wave in a tank with crest markers, a live wavelength bracket, an
amplitude arrow and a buoy riding the surface. Freeze or slow the wave to
measure crest to crest. Wavelength, period and energy feel update live.

**Optics.** A convex lens bench with focal length, object distance and
object height sliders, three principal rays with travelling light pulses,
F and 2F markers, a screen where the real image lands, and camera,
magnifying glass and projector presets. Inside the focal length the image
turns virtual and upright, exactly like a real magnifier.

**Thermodynamics.** Gas particles bounce inside a piston cylinder.
Temperature, volume and amount sliders drive particle speed and count, a
thermometer, a pressure gauge and a heater flame, all from PV = nRT.

**Formulas section.** Range, peak height, Ohm's law, electrical power,
wave speed, the lens equation and the ideal gas law explained in plain
language, tied to what the student just changed.

Every result comes with a plain English explanation generated from the
actual numbers, for example why the ball peaked where it did or why the
bigger series resistor takes the bigger voltage share.

## How it works

- `logic.js` holds all the physics as pure functions with no DOM, so the
  same code runs in the browser and in the Node test suite.
- `app.js` draws all five simulators on canvas and wires the controls. No
  libraries, no CDN, no tracking, no account.
- Design: warm cream paper, terracotta, teal and amber, serif display type.
  Deliberately not the default blue dashboard look, so it feels like a
  friendly lab notebook.

## Honest limits

PhysicsLab teaches the ideas, it does not replace a real laboratory. The
projectile ignores air resistance, so a real ball lands a little shorter.
The circuit uses ideal wires and a perfect battery. The wave is a perfect
sine wave with no damping, the lens is thin with no distortion, and the
gas is ideal. Students should build
intuition here, then follow their teacher's safety rules with real
equipment.

## Disclosure

Built during the hackathon period with AI assistance (Muse) for code,
design and copy, directed and reviewed by Joseph Olaniyi. No external APIs,
no pre existing project code, no stock assets. All artwork is drawn in code
(SVG and canvas). MIT licence.
