#!/usr/bin/env python3
"""Moon phase calculator and SVG card generator. Stdlib only."""
import argparse
import html
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

BASE = Path(__file__).resolve().parent
OUT = BASE.parent / "web" / "moon.html"
TZ = ZoneInfo("Asia/Kathmandu")
SYNODIC = 29.530588853
REF_NEW_MOON = datetime(2000, 1, 6, 18, 14, tzinfo=timezone.utc)


def parse_when(value):
    if not value:
        return datetime.now(TZ)
    value = value.strip()
    try:
        if len(value) == 10:
            moment = datetime.fromisoformat(value).replace(hour=12, tzinfo=TZ)
        else:
            moment = datetime.fromisoformat(value)
            if moment.tzinfo is None:
                moment = moment.replace(tzinfo=TZ)
            else:
                moment = moment.astimezone(TZ)
        return moment
    except ValueError:
        raise SystemExit("invalid date/time; try 2026-12-20 or 2026-12-20T11:45")


def phase_name(fraction):
    if fraction < 0.03 or fraction >= 0.97:
        return "New Moon"
    if fraction < 0.22:
        return "Waxing Crescent"
    if fraction < 0.28:
        return "First Quarter"
    if fraction < 0.47:
        return "Waxing Gibbous"
    if fraction < 0.53:
        return "Full Moon"
    if fraction < 0.72:
        return "Waning Gibbous"
    if fraction < 0.78:
        return "Last Quarter"
    return "Waning Crescent"


def moon_info(when):
    utc = when.astimezone(timezone.utc)
    age = ((utc - REF_NEW_MOON).total_seconds() / 86400.0) % SYNODIC
    fraction = age / SYNODIC
    illumination = (1.0 - math.cos(2.0 * math.pi * fraction)) / 2.0

    def next_at(target):
        delta = (target - fraction) % 1.0
        if delta < 1e-6:
            delta = 1.0
        return when + timedelta(days=delta * SYNODIC)

    return {
        "when": when,
        "age_days": age,
        "fraction": fraction,
        "illumination": illumination,
        "name": phase_name(fraction),
        "next_full": next_at(0.5),
        "next_new": next_at(0.0),
    }


def moon_svg(fraction):
    """Draw the illuminated portion as a sampled polygon, right or left lit."""
    size = 200.0
    cx = cy = size / 2.0
    radius = 82.0
    theta = 2.0 * math.pi * fraction
    k = math.cos(theta)
    points = [(cx, cy - radius)]

    if fraction <= 0.5:
        # Waxing: the right limb is lit.
        for i in range(1, 49):
            a = -math.pi / 2.0 + math.pi * i / 48.0
            points.append((cx + radius * math.cos(a), cy + radius * math.sin(a)))
    else:
        # Waning: the left limb is lit.
        for i in range(1, 49):
            a = -math.pi / 2.0 - math.pi * i / 48.0
            points.append((cx + radius * math.cos(a), cy + radius * math.sin(a)))

    # The terminator is an ellipse whose half-width is R*cos(phase angle).
    # On the waning side (fraction > 0.5) the lit limb is the left one, so
    # the terminator falls on the opposite side of centre.
    sign = 1.0 if fraction <= 0.5 else -1.0
    for i in range(1, 49):
        y = radius - 2.0 * radius * i / 48.0
        x = cx + sign * radius * k * math.sqrt(max(0.0, 1.0 - (y / radius) ** 2))
        points.append((x, cy + y))

    path = "M " + " L ".join("%.2f,%.2f" % point for point in points) + " Z"
    return f"""<svg viewBox="0 0 200 200" role="img" aria-label="Moon phase" data-lunar-image>
  <defs>
    <radialGradient id="lit" cx="35%" cy="32%" r="75%">
      <stop offset="0%" stop-color="#fffdf1"/>
      <stop offset="65%" stop-color="#e9ddbc"/>
      <stop offset="100%" stop-color="#c4b187"/>
    </radialGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <circle cx="100" cy="100" r="82" fill="#171a2b" stroke="#ffffff22" stroke-width="1"/>
  <path d="{path}" fill="url(#lit)" filter="url(#glow)" data-lunar-path data-cx="100" data-cy="100" data-radius="82"/>
  <circle cx="100" cy="100" r="82" fill="none" stroke="#ffffff22" stroke-width="1"/>
</svg>"""


def render_text(info):
    when = info["when"].strftime("%Y-%m-%d %H:%M NPT")
    return (
        "Moon — %s\n"
        "Phase        : %s\n"
        "Illumination : %.1f%%\n"
        "Age          : %.1f days\n"
        "Next full    : %s\n"
        "Next new     : %s"
    ) % (
        when,
        info["name"],
        info["illumination"] * 100.0,
        info["age_days"],
        info["next_full"].strftime("%Y-%m-%d %H:%M NPT"),
        info["next_new"].strftime("%Y-%m-%d %H:%M NPT"),
    )


def lunar_runtime(live):
    """Inline one shared browser model to keep generated pages offline."""
    if not live:
        return ""
    script = (BASE / "lunar-runtime.js").read_text(encoding="utf-8")
    return "<script>\n" + script + "\n</script>"


def render_html(info, live=False):
    when = info["when"].strftime("%Y-%m-%d %H:%M NPT")
    name = html.escape(info["name"])
    return """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Moon Card — {name}</title>
<style>
  :root {{ color-scheme: dark; }}
  *, *::before, *::after {{ box-sizing: border-box; }}
  body {{ margin: 0; min-height: 100vh; display: grid; place-items: center;
         background: radial-gradient(circle at 50% 0%, #1b2440 0%, #0b1020 60%, #070a14 100%);
         color: #eef0f7; font-family: system-ui, sans-serif; }}
  .card {{ width: min(calc(100% - 2rem), 38rem); margin: 1rem; padding: clamp(1rem, 4vw, 2rem); border-radius: 1.25rem;
          background: #10162acc; border: 1px solid #ffffff1a;
          box-shadow: 0 18px 60px #0008; text-align: center; }}
  .eyebrow {{ margin: 0; text-transform: uppercase; letter-spacing: .18em;
             font-size: .72rem; color: #aab4d4; }}
  h1 {{ margin: .35rem 0 .1rem; font-size: clamp(1.8rem, 6vw, 2.6rem); }}
  .when {{ margin: 0 0 .25rem; color: #aab4d4; }}
  .mode {{ margin: 0 0 1rem; color: #aab4d4; font-size: .74rem; }}
  .moon {{ width: min(58vw, 15rem); margin: 0 auto; filter: drop-shadow(0 0 24px #d9c78a33); }}
  .moon svg {{ width: 100%; height: auto; display: block; }}
  .stats {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: .6rem;
           margin: 1.25rem 0 .75rem; }}
  .stats div {{ background: #ffffff0d; border-radius: .75rem; padding: .7rem .4rem; }}
  .stats span {{ display: block; font-size: .68rem; text-transform: uppercase;
                letter-spacing: .08em; color: #aab4d4; }}
  .stats strong {{ display: block; margin-top: .25rem; font-size: 1.05rem; }}
  .next {{ color: #cdd5ee; font-size: .92rem; line-height: 1.55; }}
  .links {{ margin-top: 1.4rem; font-size: .86rem; }}
  a {{ color: #e8d8a3; }}
</style>
</head>
<body>
<main class="card"{live_attr}>
<p class="eyebrow">The Moon · a phase card</p>
<h1 data-lunar-name>{name}</h1>
<p class="when" data-lunar-when>{when}</p>
<p class="mode" data-lunar-mode>Approximate · generated snapshot</p>
<div class="moon">{svg}</div>
<div class="stats">
  <div><span>Illumination</span><strong data-lunar-illumination>{illum:.1f}%</strong></div>
  <div><span>Moon age</span><strong data-lunar-age>{age:.1f} days</strong></div>
  <div><span>Cycle</span><strong data-lunar-cycle>{cycle:.0f}%</strong></div>
</div>
<p class="next">Next full moon: <strong data-lunar-next-full>{next_full}</strong><br>
Next new moon: <strong data-lunar-next-new>{next_new}</strong></p>
<p class="links"><a href="index.html">Collection</a> · <a href="moonwater.html">Moonwater</a></p>
</main>
{runtime}
</body>
</html>
""".format(
        name=name,
        when=when,
        live_attr=' data-lunar-live data-lunar-title="Moon Card"' if live else "",
        runtime=lunar_runtime(live),
        svg=moon_svg(info["fraction"]),
        illum=info["illumination"] * 100.0,
        age=info["age_days"],
        cycle=info["fraction"] * 100.0,
        next_full=html.escape(info["next_full"].strftime("%Y-%m-%d %H:%M NPT")),
        next_new=html.escape(info["next_new"].strftime("%Y-%m-%d %H:%M NPT")),
    )


def main():
    parser = argparse.ArgumentParser(description="Zara MoonCard")
    parser.add_argument("when", nargs="?", help="local date/time, e.g. 2026-12-20T21:00")
    parser.add_argument("--html", action="store_true", help="write ../web/moon.html")
    args = parser.parse_args()

    info = moon_info(parse_when(args.when))
    if args.html:
        OUT.write_text(render_html(info, live=args.when is None), encoding="utf-8")
        print("wrote %s — %s, %.1f%% lit" % (OUT, info["name"], info["illumination"] * 100.0))
    else:
        print(render_text(info))


if __name__ == "__main__":
    main()
