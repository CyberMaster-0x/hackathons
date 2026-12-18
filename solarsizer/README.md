# SolarSizer NG

Know the solar system your home really needs.

Many Nigerian homes buy solar by guesswork. A seller names a price, and the
family only learns months later that the battery dies by midnight or the
inverter trips when the pumping machine starts. SolarSizer lets you check the
numbers yourself first.

## What it does

Pick what you want to power from Nigerian home appliances: TV and decoder,
standing fan, LED bulbs, fridge, deep freezer, pumping machine, air
conditioner, washing machine, blender, laptop and phones. Nothing is fixed.
For every gadget you set how many you have, the watts written on your own
gadget, and how many hours a day you use it, because a small TV can be 45W
and a big one 150W. Typical figures are only a starting point, each card
shows the usual range, and you can add your own gadget with its real watts.
Essential, Comfort and Full house presets set quantities only, and your own
watts and hours stay.

The battery runtime tracker is the heart of it. Turn things on and off and
the hours update at once, the way a real power station display does. TV and
one fan at 132W on a full 5 kWh lithium battery lasts about 31 hours. TV
only lasts about 57 hours. TV, three fans and lights at 324W drops to about
13 hours. A charge slider shows what a half full battery really gives you,
and you can test different battery sizes.

From your picks, your region's sun hours, the backup hours you want and the
NEPA hours you usually get, SolarSizer sizes the full system: how many
550W panels, what lithium battery, and what hybrid inverter, including the
extra pull when a motor starts. It shows a cost range in naira from Nigerian
market guide prices, where your power goes each day item by item, a roof
panel map where you can mark shade, a sun through the day curve, generator
fuel money saved every month, payback time, and a one page plan you can
download and take to any installer.

The plan also checks itself in plain language. It reports how much energy
the panels should make on a normal sunny day, how much battery is usable
after losses, and warns when the load is heavy to run all at once, when the
plan leans too much on NEPA, or when the battery or inverter needed is above
the largest size shown.

Everything runs on the device. No sign up, no tracking, works offline after
the first load. Your choices are remembered on your own phone or computer.

## Run it

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
```

## Tests

Pure sizing maths lives in `logic.js`, shared between the browser and Node.

```sh
node tests/logic.test.js
```

32 tests cover the runtime tracker examples, load and surge maths, panel,
battery and inverter sizing, editable wattage, quantity and hours per
gadget, custom gadgets, feasibility warnings, cost ranges, generator savings and payback.

## Honest limits

This is a planning guide, not an installation design. Prices are Nigerian
market ranges and move with the exchange rate, so treat every figure as a
range to negotiate from. Real results depend on your roof, shade, wiring and
the exact brands you buy. A qualified installer should confirm cable sizes
and protection before anything is wired.

## Developer

Joseph Olaniyi. Connect on [LinkedIn](https://www.linkedin.com/in/-josepholaniyi/).

Built with AI assistance (Muse) for code, design and copy, directed and
reviewed by Joseph Olaniyi. Layout patterns were studied from real solar
apps, then redrawn in original colours, icons and words for Nigeria.
MIT licence.
