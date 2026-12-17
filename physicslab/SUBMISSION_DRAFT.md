# STEM For Tomorrow — submission draft (paste ready, DO NOT submit without Joseph approval)

Deadline: 19 December 2026, about 8:59am Lagos (18 Dec 11:59pm PST).
Track: Mathematics and Physics. Prizes $50 / $30 / $20 plus CodeCrafters VIP.

## Project name
PhysicsLab

## Tagline
See physics move: launch projectiles, wire circuits and learn the formulas by playing with them, free for students without a school laboratory.

## Project link
https://cybermaster-0x.github.io/hackathons/physicslab/

## Source code
https://github.com/CyberMaster-0x/hackathons/tree/main/physicslab

## Description

Many students learn physics formulas from a chalkboard and never see them
happen, because their school has no working laboratory. PhysicsLab puts a
cannon and a circuit bench in the browser.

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

Every result includes a plain English explanation generated from the actual
numbers, and a formulas section ties range, peak height, Ohm's law and
power back to what the student just changed.

## Technical implementation

Vanilla HTML, CSS and JavaScript, no libraries and no build step, so it
loads fast on cheap phones and works offline after first load. All physics
lives in logic.js as pure functions shared between the browser and a Node
test suite (15 tests: range formula, 45 degree optimum, gravity scaling,
trajectory points, challenge scoring, series and parallel circuits, Ohm's
law, input clamping). Both simulators render on canvas at 60fps. Design
uses warm cream, terracotta, teal and amber with serif display type, drawn
entirely in code, no stock assets.

## Honest limits

It teaches concepts, it does not replace a real lab. Air resistance is
ignored, wires and battery are ideal. The page says so plainly and tells
students to follow teacher safety rules with real circuits.

## Disclosure

Built during the hackathon period with AI assistance (Muse) for code,
design and copy, directed and reviewed by Joseph Olaniyi. No external APIs,
no pre existing project code, no third party assets. MIT licence.

## Checklist before submitting
- [ ] Joseph approves this exact text
- [ ] Live link loads on phone and laptop
- [ ] Demo video uploaded (2 to 5 minutes) and link added
- [ ] Screenshots attached: 01 projectile, 02 circuit, 03 mobile, 04 formulas
- [ ] Track set to Mathematics and Physics
