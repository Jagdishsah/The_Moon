#!/usr/bin/env python3
"""Moonwater: a small tide drawn from the real moon. Stdlib only.

Prints a terminal note, or writes a self-contained page: an estimated lunar phase
over a dark sea, a column of shimmering reflection, and a line that
surfaces each time you tap the water. Uses moon.py for the lunar phase.

Usage:
    ./moonwater.py              # terminal note for now
    ./moonwater.py 2026-12-26   # another day
    ./moonwater.py --html       # write ../web/moonwater.html
"""

from __future__ import annotations

import argparse
import html
import json
import math
import random
from pathlib import Path

from moon import moon_info, parse_when, lunar_runtime

BASE = Path(__file__).resolve().parent
OUT = BASE.parent / "web" / "moonwater.html"

LINES = [
    "The sea never asks the moon to stay.",
    "It only keeps arriving.",
    "Some light is enough to find the way back.",
    "Nothing reflected is owned.",
    "The tide leaves, and the shore keeps its shape.",
    "Even the far side belongs to the same moon.",
    "Not a promise, not a plan.",
    "If not, I will stop calling the distance destiny.",
]

MOON_X = 650.0
MOON_Y = 150.0
MOON_R = 56.0
HORIZON = 400.0


def moon_path(fraction: float, cx: float, cy: float, radius: float) -> str:
    """Sampled silhouette of the lit portion, same geometry as moon.py."""
    theta = 2.0 * math.pi * fraction
    k = math.cos(theta)
    points = [(cx, cy - radius)]

    if fraction <= 0.5:
        for i in range(1, 49):
            a = -math.pi / 2.0 + math.pi * i / 48.0
            points.append((cx + radius * math.cos(a), cy + radius * math.sin(a)))
    else:
        for i in range(1, 49):
            a = -math.pi / 2.0 - math.pi * i / 48.0
            points.append((cx + radius * math.cos(a), cy + radius * math.sin(a)))

    sign = 1.0 if fraction <= 0.5 else -1.0
    for i in range(1, 49):
        y = radius - 2.0 * radius * i / 48.0
        x = cx + sign * radius * k * math.sqrt(max(0.0, 1.0 - (y / radius) ** 2))
        points.append((x, cy + y))

    return "M " + " L ".join("%.2f,%.2f" % point for point in points) + " Z"


def build_stars() -> str:
    rng = random.Random(90210)
    parts = []
    for i in range(116):
        x = rng.uniform(0, 900)
        y = rng.uniform(0, HORIZON - 18)
        if (x - MOON_X) ** 2 + (y - MOON_Y) ** 2 < 125 ** 2:
            continue
        r = rng.choice([0.6, 0.8, 1.0, 1.25, 1.6])
        opacity = rng.uniform(0.25, 0.85)
        if i % 5 == 0:
            duration = rng.uniform(4.5, 8.5)
            delay = rng.uniform(0, 8)
            parts.append(
                f'<circle class="star twinkle" cx="{x:.1f}" cy="{y:.1f}" '
                f'r="{r:.1f}" fill="#f4ecd8" opacity="{opacity:.2f}" '
                f'style="--twinkle-duration:{duration:.1f}s;animation-delay:-{delay:.1f}s"/>'
            )
        else:
            parts.append(
                f'<circle class="star" cx="{x:.1f}" cy="{y:.1f}" '
                f'r="{r:.1f}" fill="#f4ecd8" opacity="{opacity:.2f}"/>'
            )
    return "".join(parts)


def build_waves() -> str:
    rng = random.Random(441)
    parts = []
    for i in range(13):
        y = HORIZON + 18 + i * 15.6 + rng.uniform(-2.5, 2.5)
        amplitude = rng.uniform(1.0, 2.8)
        wavelength = rng.uniform(95, 180)
        phase = rng.uniform(0, 2 * math.pi)
        points = []
        for x in range(-40, 961, 20):
            yy = y + amplitude * math.sin(2 * math.pi * x / wavelength + phase)
            points.append(f"{x},{yy:.1f}")
        opacity = 0.06 + i * 0.008
        parts.append(
            f'<path d="M {" L ".join(points)}" fill="none" '
            f'stroke="#8ba7cf" stroke-width="1" opacity="{opacity:.2f}"/>'
        )
    return "".join(parts)


def build_reflection() -> str:
    rng = random.Random(773)
    parts = []
    for i in range(26):
        frac = i / 25.0
        y = HORIZON + 12 + i * 7.3 + rng.uniform(-1.5, 1.5)
        width = 28 + 92 * math.sin(math.pi * frac) + rng.uniform(-10, 10)
        height = 2.0 + rng.uniform(0, 2.0)
        x = MOON_X + rng.uniform(-9, 9) * (0.35 + frac * 0.8)
        lo = 0.07 + rng.uniform(0, 0.05)
        hi = 0.30 + rng.uniform(0, 0.32)
        duration = 3.8 + rng.uniform(0, 3.6)
        delay = rng.uniform(0, 5.5)
        parts.append(
            f'<rect class="shimmer" x="{x - width / 2:.1f}" y="{y:.1f}" '
            f'width="{width:.1f}" height="{height:.1f}" rx="{height / 2:.1f}" '
            f'fill="#ffe7b2" opacity="{lo:.2f}" '
            f'style="--lo:{lo:.2f};--hi:{hi:.2f};animation-duration:{duration:.1f}s;'
            f'animation-delay:-{delay:.1f}s"/>'
        )
    return "".join(parts)


def render_terminal(info: dict) -> str:
    when = info["when"].strftime("%Y-%m-%d %H:%M NPT")
    line = LINES[int(info["age_days"]) % len(LINES)]
    return "\n".join(
        [
            "  MOONWATER",
            f"  {info['name']} · {info['illumination'] * 100:.1f}% lit · {when}",
            "",
            "        .    *        .    *    .",
            "     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
            f'     ~  "{line}"  ~',
            "     ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
            "",
            "  ./moonwater.py --html   # write moonwater.html",
        ]
    )


HTML_TEMPLATE = r"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Moonwater — a small interactive tide drawn from the real moon.">
<title>Moonwater — __PHASE__</title>
<style>
  :root {
    color-scheme: dark;
    --bg: #040814;
    --ink: #edf1fb;
    --muted: #93a4c5;
    --gold: #ffe3a8;
    --line: rgba(237, 241, 251, .15);
    --serif: Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif;
    --sans: system-ui, -apple-system, "Segoe UI", sans-serif;
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  * { box-sizing: border-box; }
  html, body { min-height: 100%; }
  body {
    margin: 0;
    min-height: 100vh;
    background:
      radial-gradient(ellipse 70% 50% at 78% 0%, rgba(80, 103, 160, .26), transparent 68%),
      radial-gradient(ellipse 60% 45% at 8% 90%, rgba(55, 86, 128, .18), transparent 70%),
      linear-gradient(180deg, #050a18 0%, #081126 50%, #040711 100%);
    color: var(--ink);
    font: 16px/1.55 var(--sans);
  }
  .wrap {
    max-width: 1040px;
    margin: 0 auto;
    padding: clamp(24px, 4.5vw, 46px) 20px 30px;
  }
  .top {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 14px 24px;
    flex-wrap: wrap;
    margin-bottom: 16px;
  }
  .eyebrow {
    margin: 0 0 4px;
    color: var(--gold);
    font-size: 10.5px;
    font-weight: 650;
    letter-spacing: .22em;
    text-transform: uppercase;
    opacity: .9;
  }
  h1 {
    margin: 0;
    font: italic 400 clamp(34px, 6vw, 56px)/1.04 var(--serif);
    letter-spacing: -.015em;
    color: #fff8e9;
    text-shadow: 0 0 34px rgba(255, 224, 160, .2);
  }
  .phase {
    text-align: right;
    line-height: 1.35;
  }
  .phase strong {
    display: block;
    color: var(--gold);
    font: 600 13px/1.4 var(--mono);
    letter-spacing: .08em;
    text-transform: uppercase;
  }
  .phase span {
    display: block;
    color: var(--muted);
    font: 12px/1.5 var(--mono);
  }
  .stage {
    position: relative;
    border-radius: 24px;
    overflow: hidden;
    border: 1px solid rgba(237, 241, 251, .12);
    background: #050b18;
    box-shadow: 0 26px 78px rgba(0, 0, 0, .46);
  }
  #scene {
    display: block;
    width: 100%;
    height: auto;
    cursor: crosshair;
    user-select: none;
    -webkit-user-select: none;
    touch-action: manipulation;
  }
  .shimmer {
    animation: shimmer 4.6s ease-in-out infinite alternate;
  }
  @keyframes shimmer {
    from { opacity: var(--lo, .08); }
    to { opacity: var(--hi, .48); }
  }
  .star.twinkle {
    animation: twinkle var(--twinkle-duration, 6s) ease-in-out infinite alternate;
  }
  @keyframes twinkle {
    from { opacity: .16; }
    to { opacity: .9; }
  }
  .moon-halo { animation: halo 10s ease-in-out infinite alternate; }
  @keyframes halo {
    from { opacity: .7; }
    to { opacity: 1; }
  }
  .hint {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px 20px;
    flex-wrap: wrap;
    margin-top: 14px;
  }
  #whisper {
    margin: 0;
    max-width: 630px;
    min-height: 2.9em;
    font: italic clamp(17px, 2.2vw, 21px)/1.45 var(--serif);
    color: #f4ead3;
    transition: opacity .2s ease;
  }
  #whisper.fade { opacity: 0; }
  .btn {
    border: 1px solid var(--line);
    background: rgba(17, 28, 52, .72);
    color: var(--ink);
    border-radius: 999px;
    padding: 9px 16px;
    cursor: pointer;
    font: 13.5px/1.2 var(--sans);
    white-space: nowrap;
    transition: border-color .2s ease, color .2s ease, background .2s ease;
  }
  .btn:hover { border-color: var(--gold); color: var(--gold); }
  .btn:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
  footer {
    margin-top: 22px;
    display: flex;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    color: var(--muted);
    font: 12px/1.5 var(--mono);
    letter-spacing: .05em;
    opacity: .8;
  }
  footer a { color: var(--gold); text-decoration: none; }
  footer a:hover { text-decoration: underline; }
  @media (prefers-reduced-motion: reduce) {
    .shimmer, .star.twinkle, .moon-halo { animation: none; }
    #whisper { transition: none; }
  }
</style>
</head>
<body>
<main class="wrap"__LIVE_ATTR__>
  <header class="top">
    <div>
      <p class="eyebrow">a small lunar tide</p>
      <h1>Moonwater</h1>
    </div>
    <div class="phase">
      <strong data-lunar-name>__PHASE__</strong>
      <span data-lunar-summary>__ILLUM__% lit · __WHEN__</span>
      <span data-lunar-mode>Approximate · generated snapshot</span>
    </div>
  </header>

  <div class="stage">
    <svg id="scene" viewBox="0 0 900 620" role="img" aria-labelledby="sceneTitle sceneDesc">
      <title id="sceneTitle">Moonwater — a moon over a dark sea</title>
      <desc id="sceneDesc">An estimated lunar phase hangs over a dark sea, with its reflection drawn in shifting lines. Tap or click the water to make ripples and surface a line.</desc>
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#071128"/>
          <stop offset="68%" stop-color="#10203f"/>
          <stop offset="100%" stop-color="#192b4b"/>
        </linearGradient>
        <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#122747"/>
          <stop offset="32%" stop-color="#0a1a33"/>
          <stop offset="100%" stop-color="#030812"/>
        </linearGradient>
        <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffe5ad" stop-opacity=".42"/>
          <stop offset="38%" stop-color="#d2b477" stop-opacity=".15"/>
          <stop offset="100%" stop-color="#0b1224" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="moonLit" cx="35%" cy="32%" r="76%">
          <stop offset="0%" stop-color="#fffdf1"/>
          <stop offset="65%" stop-color="#eadfbd"/>
          <stop offset="100%" stop-color="#c6b38a"/>
        </radialGradient>
        <filter id="moonGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3.2" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7"/>
        </filter>
      </defs>

      <rect width="900" height="620" fill="url(#skyGrad)"/>
      <g aria-hidden="true">__STARS__</g>

      <g class="moon" aria-hidden="true">
        <g data-lunar-glow opacity="__LIGHT__"><circle class="moon-halo" cx="650" cy="150" r="188" fill="url(#moonHalo)"/></g>
        <circle cx="650" cy="150" r="56" fill="#172139" stroke="#ffffff22" stroke-width="1"/>
        <path d="__MOON_PATH__" fill="url(#moonLit)" filter="url(#moonGlow)" data-lunar-path data-cx="650" data-cy="150" data-radius="56"/>
        <circle cx="650" cy="150" r="56" fill="none" stroke="#ffffff22" stroke-width="1"/>
      </g>

      <rect x="0" y="400" width="900" height="220" fill="url(#seaGrad)"/>
      <path d="M 0 401 C 90 391 180 398 260 401 L 260 408 L 0 408 Z" fill="#0a1427" opacity=".85"/>
      <path d="M 900 401 C 820 394 770 397 710 401 L 710 408 L 900 408 Z" fill="#0a1427" opacity=".85"/>
      <line x1="0" y1="400.5" x2="900" y2="400.5" stroke="#a9c1e5" stroke-width="1" opacity=".13"/>

      <g class="waves" aria-hidden="true">__WAVES__</g>
      <g data-lunar-glow opacity="__LIGHT__" aria-hidden="true"><ellipse cx="650" cy="413" rx="130" ry="17" fill="#ffd58c" opacity=".12" filter="url(#soft)"/></g>
      <g class="reflection" data-lunar-glow opacity="__LIGHT__" aria-hidden="true">__REFLECTION__</g>
      <g id="ripples" aria-hidden="true"></g>
    </svg>
  </div>

  <div class="hint">
    <p id="whisper" aria-live="polite">__FIRST_LINE__</p>
    <button id="ripple" class="btn" type="button">Make a ripple</button>
  </div>

  <footer>
    <span>tap the water · let something surface</span>
    <span><a href="index.html">Collection</a> · <a href="moon.html">Moon Card</a> · <span data-lunar-when>__WHEN__</span></span>
  </footer>
</main>

__RUNTIME__
<script>
(function () {
  var LINES = __LINES_JSON__;
  var scene = document.getElementById('scene');
  var ripples = document.getElementById('ripples');
  var whisper = document.getElementById('whisper');
  var rippleButton = document.getElementById('ripple');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lineIndex = 0;
  var lineTimer = null;
  var NS = 'http://www.w3.org/2000/svg';

  function setLine(text) {
    whisper.classList.add('fade');
    window.clearTimeout(lineTimer);
    lineTimer = window.setTimeout(function () {
      whisper.textContent = text;
      whisper.classList.remove('fade');
    }, reduced ? 0 : 180);
  }

  function nextLine() {
    lineIndex = (lineIndex + 1) % LINES.length;
    setLine(LINES[lineIndex]);
  }

  function rippleAt(x, y) {
    var circle = document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', x.toFixed(1));
    circle.setAttribute('cy', y.toFixed(1));
    circle.setAttribute('r', '4');
    circle.setAttribute('fill', 'none');
    circle.setAttribute('stroke', '#ffe7b4');
    circle.setAttribute('stroke-width', '1.4');
    circle.setAttribute('opacity', '0.62');
    ripples.appendChild(circle);

    if (reduced) {
      circle.setAttribute('r', '24');
      circle.setAttribute('opacity', '0.3');
      window.setTimeout(function () { circle.remove(); }, 500);
      return;
    }

    var started = performance.now();
    var duration = 1900;

    function frame(now) {
      var p = Math.min(1, (now - started) / duration);
      var eased = 1 - Math.pow(1 - p, 2);
      circle.setAttribute('r', (4 + eased * 96).toFixed(1));
      circle.setAttribute('opacity', (0.62 * (1 - p)).toFixed(3));
      if (p < 1) {
        window.requestAnimationFrame(frame);
      } else {
        circle.remove();
      }
    }
    window.requestAnimationFrame(frame);
  }

  function pointInSvg(clientX, clientY) {
    var point = scene.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    return point.matrixTransform(scene.getScreenCTM().inverse());
  }

  scene.addEventListener('pointerdown', function (event) {
    var point = pointInSvg(event.clientX, event.clientY);
    if (point.y < 402) return;
    rippleAt(point.x, point.y);
    nextLine();
  });

  rippleButton.addEventListener('click', function () {
    rippleAt(650 + (Math.random() * 90 - 45), 505 + (Math.random() * 60 - 30));
    nextLine();
  });
})();
</script>
</body>
</html>
"""


def render_html(info: dict, live: bool = False) -> str:
    when = info["when"].strftime("%Y-%m-%d %H:%M NPT")
    phase = html.escape(info["name"])
    page = HTML_TEMPLATE
    replacements = {
        "__PHASE__": phase,
        "__LIVE_ATTR__": ' data-lunar-live data-lunar-title="Moonwater"' if live else "",
        "__RUNTIME__": lunar_runtime(live),
        "__LIGHT__": "%.3f" % (0.10 + 0.90 * info["illumination"]),
        "__ILLUM__": "%.1f" % (info["illumination"] * 100.0),
        "__WHEN__": html.escape(when),
        "__STARS__": build_stars(),
        "__MOON_PATH__": moon_path(info["fraction"], MOON_X, MOON_Y, MOON_R),
        "__WAVES__": build_waves(),
        "__REFLECTION__": build_reflection(),
        "__FIRST_LINE__": html.escape(LINES[0]),
        "__LINES_JSON__": json.dumps(LINES, ensure_ascii=False),
    }
    for token, value in replacements.items():
        page = page.replace(token, value)
    return page


def main() -> None:
    parser = argparse.ArgumentParser(description="Moonwater — a small lunar tide")
    parser.add_argument("when", nargs="?", help="local date/time, e.g. 2026-12-26T21:00")
    parser.add_argument("--html", action="store_true", help="write moonwater.html")
    args = parser.parse_args()

    info = moon_info(parse_when(args.when))
    if args.html:
        OUT.write_text(render_html(info, live=args.when is None), encoding="utf-8")
        print("wrote %s — %s, %.1f%% lit" % (OUT, info["name"], info["illumination"] * 100.0))
    else:
        print(render_terminal(info))


if __name__ == "__main__":
    main()
