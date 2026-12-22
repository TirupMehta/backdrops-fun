"use client";

import { useEffect, useRef } from "react";
import clouds, { type CloudScene } from "./scenes/CloudVolume";

const NIGHT: CloudScene = {
  masses: [
    // the bank on the left, stepping down into the gap
    [-2.05, -0.7, -0.75, 0.62, 0.55], [-1.3, -0.5, -0.95, 0.52, 0.5], [-0.72, -0.62, -0.85, 0.42, 0.42], [-0.2, -0.86, -0.9, 0.46, 0.36], [0.38, -1.05, -0.95, 0.5, 0.32],
    [-1.5, -1.2, -0.9, 1, 0.5], [0.1, -1.45, -0.9, 1, 0.45],
    // the tower on the right
    [1.22, -0.72, -1.15, 0.46, 0.42], [1.52, -0.26, -1.25, 0.46, 0.42], [1.95, 0.02, -1.3, 0.56, 0.5], [1.8, 0.36, -1.4, 0.4, 0.34], [2.3, 0.6, -1.4, 0.55, 0.45], [2, -0.65, -1.2, 0.75, 0.55], [1.4, -1.3, -1.1, 0.9, 0.5],
    // the shaded bank in front
    [1.75, -1.12, 0.05, 0.62, 0.42], [1.05, -1.3, 0, 0.5, 0.36], [0.2, -1.5, -0.1, 0.6, 0.34], [-0.75, -1.34, -0.05, 0.56, 0.38], [-1.65, -1.24, 0.05, 0.6, 0.38],
  ],
  cloud: `
// The moon hangs high on the left, a little toward the viewer. The cursor carries it about.
vec3 toLight(vec3 p){ return normalize(vec3(-.52+uHand.x*.6,.78+uHand.y*.25,.36)); }
vec3 paint(vec3 p,float shade,float open){
  float high=smoothstep(-1.15,.55,p.y), front=smoothstep(-.55,.25,p.z);
  float direct=.78*exp(-shade*30.)+.24*exp(-shade*5.);
  vec3 lit=mix(vec3(.74,.84,1.02),vec3(1.26,1.14,.92),smoothstep(.10,.75,direct))*direct*mix(1.,.24,front);
  vec3 dim=mix(vec3(.060,.078,.150),vec3(.135,.195,.310),high);
  return lit+dim*(.35+.75*open)*mix(1.,.8,front);
}`,
  sky: `
float stars(vec2 p,float cell,float odds,float size){
  p/=cell; vec2 i=floor(p), f=fract(p); float h=hash(i+3.1); if(h>odds) return 0.;
  vec2 o=.2+.6*vec2(hash(i+17.),hash(i+41.)); float b=hash(i+77.);
  float wink=.78+.22*sin(TAU*(uTime/12.*(1.+floor(b*4.))+b*9.));
  float d=length(f-o)*cell; return (.25+.9*b*b*b)*wink*(smoothstep(size*(1.+b),0.,d)+.10*b*b*exp(-d*70.));
}
vec3 sky(vec2 p){
  vec3 c=mix(vec3(.012,.020,.050),vec3(.002,.004,.015),smoothstep(-.7,.9,p.y));
  vec2 q=(p-vec2(.6,-.3))*vec2(.8,1.1); c+=vec3(.012,.018,.040)*exp(-dot(q,q));
  return c+vec3(.80,.88,1.)*(stars(p,.046,.20,.0030)*.5+stars(p+5.,.11,.34,.0042)*.95+stars(p+9.,.31,.30,.0058)*1.15);
}
vec3 spill(vec3 c){ return max(vec3(0.),c-.45)*vec3(.12,.13,.15); }`,
};

/**
 * Nocturne — moonlit cumulus rising under a field of stars. The clouds are a
 * real volume, lit by how much of it lies between each point and the moon.
 * WebGL2, no libraries.
 *
 * Fills any positioned box. The cursor moves the moonlight.
 */
export default function Nocturne({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => clouds(ref.current!, NIGHT), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#000206" }} />;
}
