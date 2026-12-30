# The_Moon
She is The Moon!

A small collection of moonlit code. Standard library Python and vanilla
JavaScript only.

Open the public site: https://moon.jagdishsah.com.np/

## Layout

```text
index.html             opens the interactive poem (home)
CNAME                  custom domain: moon.jagdishsah.com.np
web/index.html         collection index: Moon Card, Moonwater, The Lit Side, moon·term
web/moon.html          generated Moon Card
web/moonwater.html     generated Moonwater
web/the-lit-side.html  The Lit Side (interactive poem)
web/the-lit-side.css   poem styles
web/the-lit-side.js    poem interactions
moon-term/             poetic terminal (HTML, CSS, JavaScript)
python/moon.py         Moon Card calculator and card generator
python/moonwater.py    Moonwater generator (uses moon.py)
python/lunar-runtime.js shared estimate, embedded in live generated pages
tests/lunar-runtime.test.js browser/Python parity and generation tests
```

## Moon Card

`python/moon.py` computes the lunar phase for Kathmandu (now, or a date you
pass) and prints a text card. With `--html` it writes `web/moon.html`, an
offline dark card with a sampled SVG estimate of the lunar phase. When
generated without a specific date, it updates from the reader’s device clock
in Kathmandu time; explicitly dated renders remain historical snapshots.

```bash
cd python
./moon.py
./moon.py 2026-12-26T21:00
./moon.py --html
```

The calculation uses the known new moon of 2000-01-06 18:14 UTC and the mean
synodic month (29.530588853 days). The illuminated shape is a sampled
polygon — the right limb for waxing, the left for waning, with an ellipse
terminator — not a generic circle.

## Moonwater

`python/moonwater.py` turns the same phase into a small interactive tide: a
moon over a dark sea, a column of shimmering reflection, and eight anonymous
lines that surface one at a time when you tap the water. It prints a terminal
note or writes `web/moonwater.html`, a self-contained page with inline SVG,
CSS, and JavaScript and no dependencies.

```bash
cd python
./moonwater.py
./moonwater.py 2026-12-26
./moonwater.py --html
```

Generated pages (`web/moon.html`, `web/moonwater.html`) are committed so the
site can be served straight from the repository root by GitHub Pages. Both
live pages embed the same small JavaScript runtime; they refresh on load and
once a minute while visible, with no network requests. Moonwater adjusts the
stylized reflection to the estimated illumination without changing the poem
lines or ripple interaction. A dated generated snapshot remains readable
when JavaScript is off. Supplying a date/time with `--html` intentionally
creates a fixed snapshot instead.

The calculation is a mean-synodic approximation, not a precision astronomical
ephemeris or a calculation of moonrise/local visibility. The visible card
labels this limitation and the timestamp.

Run the dependency-free parity and generation regressions from the repo root
with Python 3 and Node.js:

```bash
node --test tests/lunar-runtime.test.js
```

## The Lit Side

`web/the-lit-side.html`, with separate `the-lit-side.css` and
`the-lit-side.js`, is the site's home page: root `index.html` opens it, and
the poem's footer has a small `index.html` link to the collection index at
`web/index.html`. It is an interactive expression of the anonymous poem
*The Lit Side* in six movements.

- **The wall** — move the pointer to shine a light across the plaster and
  tap or press Enter to knock; ripple rings answer.
- **The lit side** — drag across the moon (or use arrow keys) to turn it from
  full light to its far side.
- **Rough draft** — tap the casement to open one side of the window, and
  move over the closed pane to wipe a clear patch in the fog.
- **The cautious voice** — press and hold the button to lean on the door;
  release and it closes again.
- **Cathedral, exit** — switch between heart and brain to rebuild the scene
  and light the matching poem line.
- **Let you be the moon** — drag the moon across the sky, or let it drift,
  to set its distance.

It has a canvas starfield, a scroll progress rail, scroll-reveal lines, and
full `prefers-reduced-motion` support. No build step, no external libraries,
no network requests.

## moon·term

An offline poetic terminal for the almost-said, with the six sections, a constellation scene, and locally stored unsent letters. Open https://moon.jagdishsah.com.np/moon-term/ or read [the terminal README](moon-term/README.md). Drafts created on TempHost remain on that origin; the old version is available at https://temp.myzara.us.ci/moon-term/legacy.html.
