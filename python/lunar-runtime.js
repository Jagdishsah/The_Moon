/* Same mean-synodic model as moon.py; embedded by the offline HTML generators.
 * This is an estimate, not an ephemeris or a local moonrise calculation.
 */
(function () {
  "use strict";
  const DAY = 86400000;
  const SYNODIC = 29.530588853;
  const REFERENCE = Date.UTC(2000, 0, 6, 18, 14);

  function phaseName(fraction) {
    if (fraction < 0.03 || fraction >= 0.97) return "New Moon";
    if (fraction < 0.22) return "Waxing Crescent";
    if (fraction < 0.28) return "First Quarter";
    if (fraction < 0.47) return "Waxing Gibbous";
    if (fraction < 0.53) return "Full Moon";
    if (fraction < 0.72) return "Waning Gibbous";
    if (fraction < 0.78) return "Last Quarter";
    return "Waning Crescent";
  }

  function mod(value, divisor) { return ((value % divisor) + divisor) % divisor; }

  function moonInfo(when = Date.now()) {
    const timestamp = new Date(when).getTime();
    if (!Number.isFinite(timestamp)) throw new RangeError("Invalid observation time");
    const age = mod((timestamp - REFERENCE) / DAY, SYNODIC);
    const fraction = age / SYNODIC;
    function nextAt(target) {
      let delta = mod(target - fraction, 1);
      if (delta < 1e-6) delta = 1;
      return new Date(timestamp + delta * SYNODIC * DAY);
    }
    return {
      when: new Date(timestamp),
      age, fraction, illumination: (1 - Math.cos(2 * Math.PI * fraction)) / 2,
      name: phaseName(fraction), nextFull: nextAt(0.5), nextNew: nextAt(0)
    };
  }

  function formatNpt(when) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(when);
    const p = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return p.year + "-" + p.month + "-" + p.day + " " + p.hour + ":" + p.minute + " NPT";
  }

  function moonPath(fraction, cx, cy, radius) {
    if (![fraction,cx,cy,radius].every(Number.isFinite) || fraction < 0 || fraction >= 1 || radius <= 0) {
      throw new RangeError("Invalid lunar geometry");
    }
    const waxing = fraction <= 0.5;
    const sign = waxing ? 1 : -1;
    const k = Math.cos(2 * Math.PI * fraction);
    const points = [[cx, cy-radius]];
    for(let i=1;i<=48;i++) {
      const a = -Math.PI/2 + sign * Math.PI * i / 48;
      points.push([cx+radius*Math.cos(a), cy+radius*Math.sin(a)]);
    }
    for(let i=1;i<=48;i++) {
      const y = radius - 2*radius*i/48;
      const x = cx + sign*radius*k*Math.sqrt(Math.max(0,1-(y/radius)**2));
      points.push([x,cy+y]);
    }
    return "M " + points.map(p=>p.map(n=>n.toFixed(2)).join(",")).join(" L ") + " Z";
  }

  function updateLunarDisplay(root, info) {
    const when = formatNpt(info.when);
    const illumination = (info.illumination * 100).toFixed(1) + "%";
    const values = {
      "name": info.name,
      "when": when,
      "illumination": illumination,
      "age": info.age.toFixed(1)+" days",
      "cycle": (info.fraction*100).toFixed(0)+"%",
      "next-full": formatNpt(info.nextFull),
      "next-new": formatNpt(info.nextNew),
      "summary": illumination+" lit · "+when,
      "mode": "Approximate · Kathmandu time from your device clock"
    };
    for(const [key,value] of Object.entries(values)) {
      root.querySelectorAll("[data-lunar-"+key+"]").forEach(node=>{node.textContent=value;});
    }
    root.querySelectorAll("[data-lunar-path]").forEach(node=>{
      node.setAttribute("d",moonPath(info.fraction, Number(node.getAttribute("data-cx")), Number(node.getAttribute("data-cy")), Number(node.getAttribute("data-radius"))));
    });
    // A stylized reflected light level, not a physical model of tides.
    root.querySelectorAll("[data-lunar-glow]").forEach(node=>{
      node.setAttribute("opacity",(0.10+0.90*info.illumination).toFixed(3));
    });
    root.querySelectorAll("[data-lunar-image]").forEach(node=>{
      node.setAttribute("aria-label",info.name+", estimated "+illumination+" illuminated");
    });
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { SYNODIC, REFERENCE, phaseName, moonInfo, formatNpt, moonPath, updateLunarDisplay };
  }
  if (typeof document === "undefined") return;

  const root = document.querySelector("[data-lunar-live]");
  if (!root) return;
  function refresh() {
    if (document.hidden) return;
    try {
      const info = moonInfo();
      updateLunarDisplay(root, info);
      const label = root.getAttribute("data-lunar-title");
      if(label) document.title=label+" — "+info.name;
    } catch (error) {
      // Retain the dated HTML snapshot if the browser clock/timezone API is unavailable.
      console.warn("Unable to update lunar estimate; using generated snapshot.",error);
    }
  }
  refresh();
  window.addEventListener("pageshow", refresh);
  document.addEventListener("visibilitychange", refresh);
  // Refresh at most once a minute while visible; no network calls or animation loop.
  window.setInterval(refresh,60000);
})();
