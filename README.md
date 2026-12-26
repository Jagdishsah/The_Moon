# The_Moon
She is The Moon!

A small collection of moonlit code. Standard library Python and vanilla
JavaScript only.

Open the public site: https://moon.jagdishsah.com.np/

## Layout

```text
index.html             opens the interactive poem (home)
CNAME                  custom domain: moon.jagdishsah.com.np
web/index.html         collection index: Moon Card, Moonwater, The Lit Side
web/moon.html          generated Moon Card
web/moonwater.html     generated Moonwater
web/the-lit-side.html  The Lit Side (interactive poem)
web/the-lit-side.css   poem styles
web/the-lit-side.js    poem interactions
python/moon.py         Moon Card calculator and card generator
python/moonwater.py    Moonwater generator (uses moon.py)
```

## Moon Card

`python/moon.py` computes the lunar phase for Kathmandu (now, or a date you
pass) and prints a text card. With `--html` it writes `web/moon.html`, an
offline dark card with a sampled, phase-accurate SVG moon.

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
site can be served straight from the repository root by GitHub Pages.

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
