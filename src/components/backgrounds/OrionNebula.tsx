"use client";

import { useEffect, useRef } from "react";
import deepSpace, { type SpaceScene } from "./scenes/DeepSpace";

const ORION: SpaceScene = {
  turn: -0.62,
  zoom: 0.86,
  centre: [0.0, 0.02],
  churn: 3,
  gas: `
const vec2 HEART=vec2(-.085,-.02);
vec4 gas(vec2 p){
  vec2 q=bend(p,2.6,.060), f=p-HEART; float r=length(f); vec2 aim=f/max(r,.001);
  float soft=fbm(p*2.6+4.,5), fine=fbm(q*8.,5), thread=wisps(q*4.6+2.,6);
  // Streaks combed outward from the heart.
  vec2 ray=aim*2.1+f*2.4+(vec2(soft,fine)-.5)*1.1; float comb=fbm(ray*1.7+11.,5), hair=.55*wisps(ray*1.5+5.,5)+.9*thread*comb;
  // Light pulses outward from the heart, and the shell shimmers as it passes.
  float clock=TAU*uTime/12., pulse=sin(r*21.-clock*3.+soft*8.)*.65+sin(r*38.-clock*5.+fine*7.)*.35;
  // The hollow blown out by the young stars, then the edge of the tall wing above it.
  vec2 e=(bend(p,1.5,.115)*.55+q*.45-vec2(.015,-.095))/vec2(1.08,.96); float hollow=length(e)-.292;
  float t=max(0.,(q.y-.30)/.2), edge=-.245+.065*pow(t,1.3)+.235*smoothstep(.60,.72,q.y)-.30*smoothstep(.80,.93,q.y);
  edge+=(fbm(p*3.7+31.,4)-.5)*.26; float wing=mix(edge-q.x,.3,smoothstep(.12,.0,q.y));
  float side=smoothstep(.10,-.16,q.x+.35*(q.y+.1));                     // 1 in the dusty half
  float wall=min(hollow,wing);                                          // above 0, inside the dust
  // Dark teal space on the right, brown murk on the left.
  vec3 c=mix(vec3(.016,.034,.055),vec3(.070,.036,.030),smoothstep(.15,-.35,q.x+.3*q.y))*(.35+1.5*soft);
  c+=vec3(.030,.095,.200)*blob(q,vec2(-.06,.40),vec2(.17,.24))*(.35+1.5*soft);
  c+=vec3(.055,.120,.170)*blob(q,vec2(.10,.27),vec2(.26,.13))*(.25+1.7*hair);
  c+=vec3(.035,.060,.085)*blob(q,vec2(.42,.05),vec2(.28,.45))*(.4+1.2*soft);
  c+=vec3(.130,.036,.034)*blob(q,vec2(.36,-.62),vec2(.32,.26))*(.3+1.6*soft);
  // Glowing gas in the hollow: magenta at the heart, then violet, then blue.
  float open=1.-smoothstep(-.20,.12,q.x)*smoothstep(.32,.10,q.y);         // the shell is torn on the left and above
  float in_=smoothstep(mix(.015,.17,open),mix(-.05,-.15,open),hollow+(fine-.5)*.30*open);
  vec3 gasC=mix(vec3(.90,.30,.86),mix(vec3(.36,.24,.74),vec3(.10,.27,.66),smoothstep(.14,.27,r)),smoothstep(.03,.17,r));
  c+=gasC*in_*(1.+.45*pulse)*(.03+1.25*smoothstep(.30,.70,fine)*(.35+1.3*soft*soft*2.)+.42*thread)*mix(1.,.62,smoothstep(.1,.34,r));
  c+=vec3(.42,.12,.22)*in_*smoothstep(-.16,-.02,hollow)*(.25+thread*.9);
  c+=vec3(2.2,1.5,2.1)*exp(-r*r*420.)*(.7+.8*fine)*(1.+.14*sin(clock*2.))+vec3(.95,.34,.92)*exp(-r*11.)*(.35+1.1*fine);
  // The shell round it: a thin salmon thread with a soft inner glow.
  float where=.04+.96*smoothstep(-.12,.16,q.x)*smoothstep(.30,.05,q.y)+.40*smoothstep(-.18,-.32,q.y), gap=smoothstep(.05,.26,length(q-vec2(-.17,.17)));
  float line=exp(-abs(hollow)*120.)*1.05+exp(-abs(hollow+.030+.05*(soft-.5))*36.)*.34;
  c+=vec3(1.05,.33,.28)*line*where*gap*(1.+.55*sin(aim.x*5.+aim.y*8.+clock*2.+soft*9.))*(.06+2.0*smoothstep(.34,.70,fine));
  c+=vec3(.30,.13,.15)*exp(-max(hollow,0.)*13.)*step(0.,hollow)*(.2+1.2*hair)*(1.-side*.4);
  // The wing: light catches its edge, pink inside, blue-white where it boils off.
  float up=smoothstep(.12,.24,q.y)*smoothstep(.95,.70,q.y);
  c+=(vec3(1.05,.46,.40)*exp(-max(wing,0.)*24.)*smoothstep(-.014,.008,wing)*(.02+2.1*smoothstep(.36,.70,fine))+vec3(.34,.50,.66)*exp(-abs(wing)*34.)*(.3+.8*thread)
     +vec3(.42,.24,.22)*exp(-max(wing,0.)*8.5)*step(0.,wing)*(.15+1.4*thread))*up;
  // Below, rays of rusty gas fan down from the rim.
  float fan=smoothstep(-.30,-.46,q.y)*smoothstep(-1.15,-.45,q.y);
  c+=mix(vec3(.46,.17,.10),vec3(.40,.20,.24),smoothstep(-.2,.25,q.x))*fan*blob(q,vec2(.02,-.52),vec2(.34,.36))*(.10+1.9*hair+.8*comb*comb);
  c+=vec3(.42,.17,.10)*blob(q,vec2(-.36,-.08),vec2(.30,.34))*(.04+1.7*hair+1.1*smoothstep(.36,.72,fine));
  c+=vec3(.115,.060,.050)*side*(.15+1.9*smoothstep(.34,.70,fbm(q*4.+40.,5)));
  // Dust in front: tongues reaching for the heart, a pillar below, a dark arch above.
  // The dust drifts across in a slow circle.
  vec2 d=bend(p+5.+vec2(cos(clock),sin(clock))*.030,4.2,.075)-5.; float grain=fbm(d*7.,6);
  float dust=smoothstep(.02,.34,wall)*side*.62;
  dust=max(dust,blob(d,vec2(-.27,.035),vec2(.075,.11)));
  dust=max(dust,blob(d,vec2(-.21,-.025),vec2(.15,.030))*1.1);
  dust=max(dust,blob(d,vec2(-.10,-.065),vec2(.060,.024))*.95);
  dust=max(dust,blob(d,vec2(-.11,.060),vec2(.060,.026))*.9);
  dust=max(dust,smoothstep(.50,.72,fbm(d*6.+70.,5))*blob(q,vec2(-.13,-.03),vec2(.17,.15))*1.5);
  dust=max(dust,blob(d,vec2(-.155,-.45),vec2(.075,.15))*1.05);
  dust=max(dust,blob(d,vec2(-.27,.80),vec2(.15,.26)));
  dust=max(dust,blob(d,vec2(-.47,.36),vec2(.21,.24))*.9);
  // Torn by noise at every scale, so it reads as smoke.
  float torn=(fbm(d*4.+50.,5)-.5)*1.9+(grain-.5)*2.3;
  dust=smoothstep(.14,1.12,dust+torn*(.12+dust*.75))*.94;
  c*=pow(vec3(1.-dust),vec3(.85,1.2,1.3));
  c+=vec3(.260,.100,.060)*dust*(1.-dust)*1.6*exp(-r*1.2);
  c*=1.+.22*pulse*smoothstep(.75,.25,r);
  return vec4(max(c,0.)*1.05,min(1.,dust+.25*side*soft));
}`,
  stars: `
vec3 stars(vec2 p,vec4 g){
  float clear=1.-g.a*.80;
  vec3 s=(field(.6,.0140,.30,.62,1.)*.45+field(.9,.0300,.34,.80,2.)*.75)*clear+fly(1.5,.0850,.38,1.35,3.)*(1.6*mix(clear,1.,.4))+fly(2.2,.2100,.48,2.1,4.)*2.1;
  s+=streak(5.1,vec2(1.45,.86),vec2(-.85,-.36));
  s+=sun(p,vec2(.341,.424),vec3(1.,.42,.22),.040,.1)+sun(p,vec2(.27,.715),vec3(.25,.38,1.),.021,.4)+sun(p,vec2(.346,.985),vec3(.22,.35,1.),.034,.6);
  s+=sun(p,vec2(.305,-.415),vec3(.16,.50,1.),.026,.8)*.75+sun(p,vec2(-.02,.262),vec3(.30,.50,1.),.018,.2)+sun(p,vec2(.03,.782),vec3(.40,.42,1.),.016,.5);
  // The young cluster that lights everything.
  s+=sun(p,vec2(-.078,-.030),vec3(1.,.70,1.),.020,.3)+sun(p,vec2(-.055,-.052),vec3(.8,.75,1.),.014,.7)+sun(p,vec2(-.098,-.055),vec3(.9,.7,1.),.013,.9)+sun(p,vec2(-.060,.004),vec3(1.,.7,1.),.012,.1);
  return s;
}`,
};

/**
 * Orion Nebula — a cluster of young stars lighting the hollow it has blown in
 * a cloud of gas, with rust-dark dust reaching across. Light pulses outward through
 * the gas and near stars drift past. WebGL2, no libraries.
 *
 * Fills any positioned box: upright on tall screens, slanting across wide ones.
 * The cursor shifts the depths and brightens the stars around it.
 */
export default function OrionNebula({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => deepSpace(ref.current!, ORION), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#07080d" }} />;
}
