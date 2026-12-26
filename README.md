# The_Moon
She is The Moon!

A small collection of moonlit code. Standard library only.

Open the public site: https://jagdishsah.github.io/The_Moon/

## Layout

```text
index.html          landing page
web/moon.html       generated Moon Card
web/moonwater.html  generated Moonwater
python/moon.py      Moon Card calculator and card generator
python/moonwater.py Moonwater generator (uses moon.py)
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
