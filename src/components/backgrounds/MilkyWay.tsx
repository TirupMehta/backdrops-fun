"use client";

import { useEffect, useRef } from "react";
import deepSpace, { type SpaceScene } from "./scenes/DeepSpace";

const VIOLET: SpaceScene = {
  turn: 1.02,
  zoom: 0.92,
  centre: [0.02, -0.06],
  churn: 3.4,
  gas: `
vec4 gas(vec2 p){
  vec2 q=bend(p,2.2,.085); float soft=fbm(p*3.1+2.,5), fine=fbm(q*7.+9.,5), thread=wisps(q*5.5,5);
  float lean=-.04+.10*p.y, x=q.x-lean, low=smoothstep(.95,-.35,p.y);
  // The band: violet through the middle, blue where it thins out.
  float band=exp(-x*x/(.045+.055*low)), veil=exp(-x*x/.30);
  vec3 c=vec3(.050,.055,.200)*veil*(.35+1.1*soft)*mix(.45,1.,low);
  c+=vec3(.30,.105,.46)*band*(.25+1.3*soft*soft*2.)*(.25+.85*low);
  c+=vec3(.05,.09,.30)*blob(q,vec2(-.42,.30),vec2(.26,.42))*soft*1.6;
  // Clouds of stars too far to tell apart, from the bright heart outward.
  float grit=fbm(q*19.+3.,4), rough=(.12+1.75*smoothstep(.34,.68,fine))*(.45+1.1*smoothstep(.32,.66,grit));
  c+=vec3(1.55,.92,.98)*blob(q,vec2(-.135,-.235),vec2(.085,.135))*rough*1.45;
  c+=vec3(1.45,.62,.34)*blob(q,vec2(-.095,-.320),vec2(.085,.095))*rough*1.25;
  c+=vec3(.66,.27,.72)*blob(q,vec2(-.16,-.12),vec2(.17,.30))*rough*.85;
  c+=vec3(.72,.26,.62)*blob(q,vec2(-.20,-.52),vec2(.075,.12))*rough*.95;
  c+=vec3(.62,.44,.95)*blob(q,vec2(.105,.575),vec2(.115,.09))*rough*.95;
  c+=vec3(.26,.26,.80)*blob(q,vec2(.01,.66),vec2(.13,.12))*rough*.62;
  c+=vec3(.86,.38,.62)*blob(q,vec2(.045,.27),vec2(.085,.10))*rough*.85;
  c+=vec3(.36,.30,.95)*blob(q,vec2(.075,.075),vec2(.075,.075))*rough*.75;
  c+=vec3(.62,.20,.55)*blob(q,vec2(.13,-.66),vec2(.15,.15))*rough*.80;
  c+=vec3(.50,.16,.10)*blob(q,vec2(.155,-.22),vec2(.095,.20))*rough*.90;
  c+=vec3(.34,.13,.44)*blob(q,vec2(.27,-.08),vec2(.17,.25))*rough*.55;
  c+=vec3(.42,.20,.62)*blob(q,vec2(.17,.82),vec2(.09,.08))*rough*.5;
  c*=.82+.55*thread;
  // Slow waves of light travel up the band.
  float t=TAU*uTime/12., run=sin(q.y*5.2-t*2.+soft*7.)*.6+sin(q.y*9.5-t*3.+x*6.)*.4;
  c*=1.+.42*run*band;
  // Dust: a dark river down the middle, with ragged banks and side streams.
  vec2 d=bend(p+3.,3.3,.10)-3.; float s=d.y;
  float river=.02+.13*smoothstep(.0,.75,s)+.045*sin(s*6.+.6)-.03*smoothstep(-.3,-.9,s), off=(d.x-river)/(.085+.035*sin(s*9.)+.075*smoothstep(-.1,-.8,s));
  float dust=1.12*exp(-off*off)*(.84+.16*sin(s*13.+1.));
  dust=max(dust,.95*blob(d,vec2(.215,-.375),vec2(.13,.11)));
  dust=max(dust,.80*blob(d,vec2(.04,.415),vec2(.18,.075)));
  dust=max(dust,.80*blob(d,vec2(.20,.68),vec2(.12,.10)));
  dust=max(dust,.60*blob(d,vec2(-.20,.01),vec2(.19,.035)));
  dust=max(dust,.45*band);
  // Torn by noise at every scale: soft veils, not solid ink.
  float torn=(fbm(d*4.5+20.,5)-.5)*2.6+(fbm(d*13.,5)-.5)*1.7;
  dust=smoothstep(.16,1.02,dust+torn*(.25+dust*.55))*.92;
  // What light gets through the dust comes out red.
  c*=pow(vec3(1.-dust),vec3(.85,1.30,1.08));
  c+=vec3(.20,.060,.060)*dust*(1.-dust)*band*2.2;
  return vec4(max(c,0.)*1.12+vec3(.003,.003,.010),dust);
}`,
  stars: `
// A round knot, where small stars crowd together.
float knot(vec2 p,vec2 c,float r){ p-=c; return exp(-dot(p,p)/(r*r)); }
vec3 stars(vec2 p,vec4 g){
  float lit=dot(g.rgb,vec3(.4)), clear=1.-g.a*.72, x=p.x+.04, crowd=.35+.9*exp(-x*x*3.5)+lit*.8;
  vec3 s=field(.6,.0085,.50,.62,1.)*.62*crowd+field(.8,.0130,.55,.72,2.)*.80*crowd+field(1.2,.0240,.50,.86,3.)*.95;
  s=s*clear+fly(1.7,.0600,.42,1.15,4.)*1.5+fly(2.4,.1500,.40,1.75,5.)*2.;
  s+=streak(2.2,vec2(.95,.88),vec2(-.95,-.42))+streak(8.4,vec2(-1.25,.62),vec2(.80,-.34));
  s+=sun(p,vec2(-.217,-.508),vec3(1.,.62,.95),.020,.1)*.9+sun(p,vec2(.33,.93),vec3(.35,.55,1.),.017,.4)+sun(p,vec2(-.353,.28),vec3(.35,.62,1.),.014,.7);
  s+=sun(p,vec2(-.015,-.165),vec3(1.,.50,.95),.015,.3)*.8+sun(p,vec2(.22,-.44),vec3(.9,.8,1.),.015,.9)*.8+sun(p,vec2(-.41,.572),vec3(1.,.65,.30),.013,.6);
  return s+field(1.,.0070,.70,.70,6.)*vec3(.75,.70,1.)*(knot(p,vec2(.075,.07),.055)+knot(p,vec2(-.075,-.525),.03)+knot(p,vec2(-.02,-.93),.035))*1.8;
}`,
};

/**
 * Milky Way — the violet heart of the galaxy behind a river of dark dust,
 * with thousands of stars in five depths. You drift through the nearest ones
 * while the gas rolls and light runs along the band. WebGL2, no libraries.
 *
 * Fills any positioned box: upright on tall screens, slanting across wide ones.
 * The cursor shifts the depths and brightens the stars around it.
 */
export default function MilkyWay({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => deepSpace(ref.current!, VIOLET), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#04030c" }} />;
}
