# PhysicsLab

**See physics move.** PhysicsLab is a free interactive physics lab for
students whose schools have no working laboratory. Instead of copying
formulas from a chalkboard, you launch a projectile, wire a circuit, change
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

15 tests cover the projectile maths (range formula, 45 degree optimum,
symmetry, Moon gravity, launch height, trajectory points, best angle),
challenge scoring, series and parallel circuits, Ohm's law, the open
switch, input clamping and the plain English explanations.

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

**Formulas section.** Range, peak height, Ohm's law and electrical power
explained in plain language, tied to what the student just changed.

Every result comes with a plain English explanation generated from the
actual numbers, for example why the ball peaked where it did or why the
bigger series resistor takes the bigger voltage share.

## How it works

- `logic.js` holds all the physics as pure functions with no DOM, so the
  same code runs in the browser and in the Node test suite.
- `app.js` draws both simulators on canvas and wires the controls. No
  libraries, no CDN, no tracking, no account.
- Design: warm cream paper, terracotta, teal and amber, serif display type.
  Deliberately not the default blue dashboard look, so it feels like a
  friendly lab notebook.

## Honest limits

PhysicsLab teaches the ideas, it does not replace a real laboratory. The
projectile ignores air resistance, so a real ball lands a little shorter.
The circuit uses ideal wires and a perfect battery. Students should build
intuition here, then follow their teacher's safety rules with real
equipment.

## Disclosure

Built during the hackathon period with AI assistance (Muse) for code,
design and copy, directed and reviewed by Joseph Olaniyi. No external APIs,
no pre existing project code, no stock assets. All artwork is drawn in code
(SVG and canvas). MIT licence.
