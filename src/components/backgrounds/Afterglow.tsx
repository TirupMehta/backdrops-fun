"use client";

import { useEffect, useRef } from "react";
import clouds, { type CloudScene } from "./scenes/CloudVolume";

const DUSK: CloudScene = {
  masses: [
    // the tower, just left of centre
    [-0.42, 0.3, -1.45, 0.55, 0.52], [-0.12, 0.62, -1.5, 0.4, 0.32], [0.3, 0.42, -1.55, 0.42, 0.4], [-0.95, 0.02, -1.4, 0.5, 0.42], [0.2, -0.1, -1.75, 0.8, 0.5],
    // shoulders on both sides
    [-2.05, 0.05, -1.1, 0.5, 0.45], [-1.5, -0.3, -1.05, 0.55, 0.4], [1.15, 0, -1.6, 0.6, 0.42], [1.75, 0.12, -1.45, 0.55, 0.42], [2.35, 0.32, -1.3, 0.5, 0.45],
    // the rim of the hollow
    [-0.85, -0.5, -0.8, 0.55, 0.38], [-0.25, -0.75, -0.75, 0.45, 0.28], [1.5, -0.5, -0.9, 0.5, 0.38], [0.85, -0.72, -0.85, 0.42, 0.28],
    // a wall behind, so the hollow has a back
    [-1.2, -0.75, -1.5, 1.1, 0.6], [0.35, -0.85, -1.6, 1.2, 0.6], [1.9, -0.6, -1.5, 1.1, 0.65],
    // cool banks in front
    [-1.75, -1.02, -0.15, 0.55, 0.38], [-1.05, -1.2, -0.05, 0.5, 0.34], [-0.35, -1.26, 0, 0.45, 0.32], [0.45, -1.06, -0.05, 0.48, 0.38], [1.1, -0.98, -0.1, 0.5, 0.42], [1.8, -0.78, -0.15, 0.52, 0.5], [0, -1.6, -0.3, 2, 0.4],
  ],
  cloud: `
// A light hidden in the hollow. It wanders slowly, and leans toward the cursor.
vec3 core(){ float a=TAU*uTime/12.; return vec3(.32+.10*sin(a)+uHand.x*.35,-.16+.05*cos(a)+uHand.y*.18,-.92); }
vec3 toLight(vec3 p){ return normalize(core()-p); }
vec3 paint(vec3 p,float shade,float open){
  float d=length((core()-p)*vec3(.82,1.,.9)), front=smoothstep(-.62,-.12,p.z), low=smoothstep(.1,-1.,p.y);
  // Colour runs outward from the light: gold, apricot, coral, rose, lavender.
  vec3 c=mix(vec3(1.18,.86,.24),vec3(1.10,.52,.22),smoothstep(.22,.62,d));
  c=mix(c,vec3(1.,.36,.30),smoothstep(.50,.90,d));
  c=mix(c,vec3(.95,.40,.58),smoothstep(.80,1.35,d));
  c=mix(c,vec3(.56,.44,.86),smoothstep(1.35,2.3,d));
  float direct=exp(-shade*9.), soft=exp(-shade*2.2);
  vec3 lit=c*(.80*direct+.40*soft+.16);
  lit+=vec3(1.1,.62,.16)*exp(-d*d*5.)*.55;                  // the glow soaks through what is closest
  // Rose light from the sky above finds the tops.
  lit+=vec3(.42,.15,.30)*open*smoothstep(-.6,.7,p.y)*(1.-front)*.55;
  vec3 cool=mix(vec3(.13,.24,.62),vec3(.05,.45,.60),smoothstep(-.6,1.5,p.x));
  vec3 bank=cool*(.38+.85*open)+vec3(.80,.36,.62)*direct*.62*exp(-d*.55)+vec3(.30,.16,.36)*open*open*.55;
  return mix(mix(lit,lit*vec3(.80,.78,1.06),low*.35),bank,front);
}`,
  sky: `
vec3 sky(vec2 p){
  vec3 c=mix(vec3(.24,.10,.38),vec3(.045,.060,.27),smoothstep(-.3,.85,p.y));
  vec2 q=(p-vec2(.75,.2))*vec2(.8,1.3); return c+vec3(.22,.05,.16)*exp(-dot(q,q)*1.6);
}
vec3 spill(vec3 c){ return max(vec3(0.),c-.55)*vec3(.34,.26,.30); }`,
};

/**
 * Afterglow — a coral cloud tower on an indigo sky, lit from inside by a
 * light you never see. The clouds are a real volume, and the colour comes
 * from how far the light has travelled through it. WebGL2, no libraries.
 *
 * Fills any positioned box. The hidden light leans toward the cursor.
 */
export default function Afterglow({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => clouds(ref.current!, DUSK), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#111550" }} />;
}
