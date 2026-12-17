# STEM For Tomorrow — submission draft (paste ready, DO NOT submit without Joseph approval)

Deadline: 19 December 2026, about 8:59am Lagos (18 Dec 11:59pm PST).
Track: Mathematics and Physics. Prizes $50 / $30 / $20 plus CodeCrafters VIP.

## Project name
PhysicsLab

## Tagline
See physics move: pick a topic from the dashboard and learn projectile motion, circuits, waves, optics and thermodynamics by playing with live simulators, free for students without a school laboratory.

## Project link
https://cybermaster-0x.github.io/hackathons/physicslab/

## Source code
https://github.com/CyberMaster-0x/hackathons/tree/main/physicslab

## Description

Many students learn physics formulas from a chalkboard and never see them
happen, because their school has no working laboratory. PhysicsLab opens on a dashboard
topic picker with five live benches in the browser.

In the projectile simulator, students change launch angle, speed and tower
height, switch gravity between Earth, Moon, Mars and Jupiter, and watch the
predicted arc, animated flight, range, peak height and flight time update
live. A target challenge plants a flag at a random distance and scores each
landing, so the speed squared rule is discovered by playing, not memorised.

In the circuit simulator, students set battery voltage and two resistors,
flip between series and parallel, open and close the switch, and watch
charge dots flow at a speed set by the real current while bulbs glow by
real power. Per branch voltage, current and power are shown, with a live
I = V / R readout.

The waves bench drives a travelling sine wave with crest markers and a
live wavelength bracket, so v = fλ is measured, not memorised. The optics
bench bends three principal rays through a convex lens, with camera,
magnifying glass and projector presets and a screen where the real image
lands. The thermodynamics bench bounces gas particles inside a piston
cylinder, with temperature, volume and amount driving particle speed, a
pressure gauge and PV = nRT live.

Every result includes a plain English explanation generated from the actual
numbers, and a formulas section ties range, peak height, Ohm's law, power,
wave speed, the lens equation and the ideal gas law back to what the
student just changed. The dashboard tracks exploration progress as topics
are opened.

## Technical implementation

Vanilla HTML, CSS and JavaScript, no libraries and no build step, so it
loads fast on cheap phones and works offline after first load. All physics
lives in logic.js as pure functions shared between the browser and a Node
test suite (25 tests: range formula, 45 degree optimum, gravity scaling,
trajectory points, challenge scoring, series and parallel circuits, Ohm's
law, wave speed and period, the lens equation including virtual and at
focus cases, the ideal gas law, input clamping). All five simulators
render on canvas. Design
uses warm cream, terracotta, teal and amber with serif display type, drawn
entirely in code, no stock assets.

## Honest limits

It teaches concepts, it does not replace a real lab. Air resistance is
ignored, wires and battery are ideal, the wave has no damping, the lens
is thin and the gas is ideal. The page says so plainly and tells
students to follow teacher safety rules with real circuits.

## Disclosure

Built during the hackathon period with AI assistance (Muse) for code,
design and copy, directed and reviewed by Joseph Olaniyi. No external APIs,
no pre existing project code, no third party assets. MIT licence.

## Checklist before submitting
- [ ] Joseph approves this exact text
- [ ] Live link loads on phone and laptop
- [ ] Demo video uploaded (2 to 5 minutes) and link added
- [ ] Screenshots attached: 01 dashboard, 02 projectile, 03 circuit, 04 waves, 05 optics, 06 thermo, 10 mobile dashboard
- [ ] Track set to Mathematics and Physics
