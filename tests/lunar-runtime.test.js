"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {execFileSync} = require("node:child_process");
const lunar = require("../python/lunar-runtime.js");
const root=path.resolve(__dirname,"..");
const python=path.join(root,"python");
const source=fs.readFileSync(path.join(python,"lunar-runtime.js"),"utf8");
const read=file=>fs.readFileSync(path.join(root,file),"utf8");

const pyOracle = `import json,sys,datetime,re
from moon import moon_info,moon_svg,TZ
from moonwater import moon_path
out=[]
for raw in sys.argv[1:]:
    moment=datetime.datetime.fromtimestamp(float(raw)/1000,datetime.timezone.utc).astimezone(TZ)
    x=moon_info(moment)
    path=moon_path(x["fraction"],650,150,56)
    out.append(dict(age=x["age_days"],fraction=x["fraction"],illumination=x["illumination"],name=x["name"],when=x["when"].strftime("%Y-%m-%d %H:%M NPT"),next_full=x["next_full"].timestamp()*1000,next_new=x["next_new"].timestamp()*1000,water_path=path))
print(json.dumps(out))`;

function points(svgPath) { return svgPath.match(/-?\d+\.\d+/g).map(Number); }

test("browser approximation matches Python model and SVG geometry across dates and lunar phases",()=>{
  const samples=[
    Date.parse("1999-12-31T00:00:00Z"),lunar.REFERENCE,lunar.REFERENCE+lunar.SYNODIC*86400000*.25,
    lunar.REFERENCE+lunar.SYNODIC*86400000*.5,lunar.REFERENCE+lunar.SYNODIC*86400000*.75,
    Date.parse("2026-12-26T17:22:00Z"),Date.parse("2026-12-29T16:15:00Z"),
    Date.parse("2026-12-31T18:15:00Z"),Date.parse("2028-02-29T00:00:00Z")
  ].map(Math.trunc);
  const expected=JSON.parse(execFileSync("python3",["-c",pyOracle,...samples.map(String)],{cwd:python,encoding:"utf8"}));
  samples.forEach((date,i)=>{
    const actual=lunar.moonInfo(date), ref=expected[i];
    assert.ok(Math.abs(actual.age-ref.age)<1e-8);
    assert.ok(Math.abs(actual.fraction-ref.fraction)<1e-8);
    assert.ok(Math.abs(actual.illumination-ref.illumination)<1e-8);
    assert.equal(actual.name,ref.name);
    assert.equal(lunar.formatNpt(actual.when),ref.when);
    assert.ok(Math.abs(+actual.nextFull-ref.next_full)<2);
    assert.ok(Math.abs(+actual.nextNew-ref.next_new)<2);
    const a=points(lunar.moonPath(actual.fraction,650,150,56)), b=points(ref.water_path);
    assert.equal(a.length,b.length);
    a.forEach((n,j)=>assert.ok(Math.abs(n-b[j])<=.011,"SVG coordinate differs for "+new Date(date).toISOString()+" at "+j+": "+n+" vs "+b[j]+" fraction "+actual.fraction+" vs "+ref.fraction));
    assert.ok(actual.illumination>=0&&actual.illumination<=1);
  });
});

test("Kathmandu date rollover is based on the UTC instant, not host timezone",()=>{
  assert.equal(lunar.formatNpt(new Date("2026-12-31T18:14:00Z")),"2026-12-31 23:59 NPT");
  assert.equal(lunar.formatNpt(new Date("2026-12-31T18:15:00Z")),"2027-01-01 00:00 NPT");
  assert.throws(()=>lunar.moonInfo("invalid"),RangeError);
});

test("live display updates text, lunar silhouette, and reflected light without altering poem lines",()=>{
  const make=(attrs={})=>({attrs:{...attrs},textContent:"",getAttribute(k){return this.attrs[k];},setAttribute(k,v){this.attrs[k]=v;}});
  const entries={};
  for(const key of ["name","when","illumination","age","cycle","next-full","next-new","summary","mode","image","glow","path"]) entries[key]=[make()];
  entries.path=[make({"data-cx":"100","data-cy":"100","data-radius":"82"}),make({"data-cx":"650","data-cy":"150","data-radius":"56"})];
  const root={querySelectorAll(selector){const key=selector.slice("[data-lunar-".length,-1);return entries[key]||[];}};
  const first=lunar.moonInfo("2026-12-26T17:22:00Z"),later=lunar.moonInfo("2026-12-29T16:15:00Z");
  lunar.updateLunarDisplay(root,first);
  const firstPath=entries.path[0].attrs.d;
  assert.equal(entries.illumination[0].textContent,"93.0%");
  lunar.updateLunarDisplay(root,later);
  assert.equal(entries.when[0].textContent,"2026-12-29 22:00 NPT");
  assert.equal(entries.illumination[0].textContent,"69.8%");
  assert.notEqual(entries.path[0].attrs.d,firstPath);
  assert.equal(entries.path[1].attrs.d,lunar.moonPath(later.fraction,650,150,56));
  assert.match(entries.mode[0].textContent,/device clock/);
  assert.match(entries.image[0].attrs["aria-label"],/69.8%/);
  assert.ok(Number(entries.glow[0].attrs.opacity)<1);
});

test("browser script updates on open, visibility and minute tick without network access",()=>{
  const seen={}, handlers={};
  let now=Date.parse("2026-12-29T16:15:00Z"), interval;
  class FakeDate extends Date { static now(){return now;} }
  const el={textContent:""};
  const root={getAttribute:()=> "Moon Card",querySelectorAll:s=>s==="[data-lunar-when]"?[el]:[]};
  const document={hidden:false,title:"snapshot",querySelector:()=>root,addEventListener:(k,f)=>handlers[k]=f};
  const window={addEventListener:(k,f)=>handlers[k]=f,setInterval:(f,ms)=>{interval={f,ms};}};
  vm.runInNewContext(source,{document,window,Date:FakeDate,Intl,console});
  assert.equal(el.textContent,"2026-12-29 22:00 NPT");
  assert.match(document.title,/Moon Card/);
  assert.equal(interval.ms,60000);
  now+=60000;interval.f();assert.equal(el.textContent,"2026-12-29 22:01 NPT");
  document.hidden=true;now+=60000;interval.f();assert.equal(el.textContent,"2026-12-29 22:01 NPT");
  document.hidden=false;handlers.visibilitychange();assert.equal(el.textContent,"2026-12-29 22:02 NPT");
});

test("committed generated pages match their live templates; fixed-date snapshots stay fixed",()=>{
  const generated=JSON.parse(execFileSync("python3",["-c",`import json
from moon import moon_info,parse_when,render_html
from moonwater import render_html as water
x=moon_info(parse_when("2026-12-29T22:00"))
print(json.dumps(dict(card=render_html(x,live=True),water=water(x,live=True),fixed_card=render_html(x),fixed_water=water(x))))`],{cwd:python,encoding:"utf8"}));
  assert.equal(read("web/moon.html"),generated.card);
  assert.equal(read("web/moonwater.html"),generated.water);
  for(const html of [generated.card,generated.water]) {
    assert.match(html,/<main[^>]+data-lunar-live/);
    assert.match(html,/Approximate · generated snapshot/);
    for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1]);
    assert.doesNotMatch(html,/<script[^>]+src=/);
  }
  for(const html of [generated.fixed_card,generated.fixed_water]) {
    assert.doesNotMatch(html,/<main[^>]+data-lunar-live/);
    assert.doesNotMatch(html,/function updateLunarDisplay/);
    assert.match(html,/2026-12-29 22:00 NPT/);
  }
  assert.match(generated.water,/function nextLine\(\)/);
});
