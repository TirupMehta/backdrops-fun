"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/* The scene is composed on a 735 × 414 sheet and 10 units tall at the tree, so
   at() turns a point on that sheet, at any depth, into world space. */
const DIST = 18.66;
const EYE = -1.5;
const TAN = 5 / DIST;
const HORIZON = -0.3;
/** Everything repeats after this many seconds, so a recording loops without a seam. */
const LOOP = 12;

function at(px: number, py: number, z = 0) {
  const d = DIST - z;
  return new THREE.Vector3(((px - 367) / 41.4) * (d / DIST), EYE + ((207 - py) / 207 - HORIZON) * d * TAN, z);
}

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Far edge of the lavender. Behind it lie the pond and the straw-coloured banks. */
const edge = (x: number) => -1.3 - 9 * smooth(-1.5, -7, x) + 3.6 * smooth(0.6, 2.4, x) + 0.35 * Math.sin(x * 1.3);

function ground(x: number, z: number) {
  let y = -2.4 - 0.105 * Math.max(0, z) + 0.95 * smooth(-1, -9, x) - 0.35 * smooth(1.5, 7, x) * smooth(-3, 1, z);
  y += 0.07 * Math.sin(x * 1.1 + z * 0.6) + 0.05 * Math.sin(x * 0.5 - z * 1.3);
  // The pond, then the banks rising behind it.
  y -= 0.95 * Math.exp(-(((x - 3.5) / 2.5) ** 2) - ((z + 3.6) / 4.6) ** 2);
  y += 1.25 * smooth(-8, -17, z) * smooth(2.5, 9, x) + 0.4 * smooth(-7, -15, z) * smooth(3, -4, x);
  return y;
}

const COMMON = /* glsl */ `
uniform float uTime;
uniform vec3 uHand;   // where the pointer meets the field, and how strongly it is felt
const float W = ${((2 * Math.PI) / LOOP).toFixed(8)};
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float fbm(vec2 p){ return .5*noise(p)+.27*noise(p*2.03+7.)+.15*noise(p*4.1+3.)+.08*noise(p*8.2); }
// Whole multiples of W only, so the wind is back where it started after one loop.
float wind(vec2 p){
  return .55*sin(2.*W*uTime-p.x*.55+p.y*.3)+.28*sin(5.*W*uTime-p.x*1.4-p.y*.7)+.17*sin(9.*W*uTime-p.x*2.9+p.y*1.9);
}
// The whole tree leans together: nothing at the root, most at the ends of the canopy.
vec3 sway(vec3 p){
  float h=max(0.,p.y+1.1), k=h*h*.011+max(0.,-p.x-.2)*.02;
  float a=.7*sin(W*uTime+.4)+.3*sin(3.*W*uTime+p.x*.5);
  return p+vec3(a*k*1.3,-abs(a)*k*.25+.35*k*sin(2.*W*uTime+p.x*.8),k*.6*sin(2.*W*uTime+1.));
}
// The tree is the lamp of the scene. Its light falls off across the field and the rocks.
float treeGlow(vec3 p){ vec3 d=(p-vec3(-1.6,-1.2,.4))*vec3(.27,.5,.3); return exp(-dot(d,d)); }
`;

const SKY_VERT = /* glsl */ `
varying vec2 vNdc;
void main(){ vNdc=position.xy; gl_Position=vec4(position.xy,.99999,1.); }`;

const SKY_FRAG = /* glsl */ `
${COMMON}
varying vec2 vNdc;
uniform vec2 uHalf;
uniform float uShift;
float ridge(float x){
  float h=0.;
  vec3 m[9];
  m[0]=vec3(-20.,58.,120.); m[1]=vec3(60.,22.,48.); m[2]=vec3(250.,18.,110.); m[3]=vec3(445.,52.,62.);
  m[4]=vec3(545.,32.,62.); m[5]=vec3(712.,46.,52.); m[6]=vec3(-230.,64.,110.); m[7]=vec3(900.,58.,110.); m[8]=vec3(350.,20.,60.);
  for(int i=0;i<9;i++){ float d=(x-m[i].x)/m[i].z; h=max(h,m[i].y*exp(-d*d*.8)) ; }
  return h+(fbm(vec2(x*.035,2.))-.5)*13.+(noise(vec2(x*.16,5.))-.5)*3.;
}
void main(){
  vec2 w=vec2(vNdc.x*uHalf.x+uShift, ${EYE.toFixed(2)}+(vNdc.y-(${HORIZON.toFixed(2)}))*uHalf.y);
  vec2 p=vec2(367.+w.x*41.4, 207.-w.y*41.4);                 // the sheet: x right, y down
  float up=clamp((275.-p.y)/275.,0.,1.6);
  vec3 col=mix(vec3(.61,.53,.71),vec3(.40,.355,.565),smoothstep(0.,.55,up));
  col=mix(col,vec3(.235,.215,.385),smoothstep(.4,1.15,up));
  col=mix(col,vec3(.255,.225,.41),smoothstep(300.,820.,p.x)*.72);
  // Last daylight, low on the left.
  vec2 g=(p-vec2(-30.,165.))/vec2(270.,125.);
  col=mix(col,vec3(.90,.69,.735),.88*exp(-dot(g,g)));
  g=(p-vec2(120.,262.))/vec2(230.,42.);
  col=mix(col,vec3(.83,.67,.74),.55*exp(-dot(g,g)));
  // Thin haze that turns over in place.
  float a=W*uTime;
  col+=(fbm(p*vec2(.006,.022)+.35*vec2(cos(a),sin(a)))-.5)*.045;
  // The tree lights the air around it.
  g=(p-vec2(312.,165.))/vec2(165.,125.);
  col+=vec3(.13,.075,.23)*exp(-dot(g,g))*(.92+.08*sin(2.*a));

  float far=272.-ridge(p.x);
  float k=smoothstep(far-.7,far+.7,p.y);
  vec3 hill=mix(vec3(.245,.225,.385),vec3(.40,.345,.52),smoothstep(0.,60.,p.y-far));
  hill=mix(hill,vec3(.50,.40,.55),.45*exp(-pow((p.x-40.)/210.,2.)));
  hill+=(fbm(p*.045)-.5)*.045;
  col=mix(col,hill,k);
  float nearHill=274.-10.*exp(-pow((p.x-118.)/52.,2.))-17.*exp(-pow((p.x-655.)/62.,2.))-9.*exp(-pow((p.x-575.)/50.,2.))+(fbm(vec2(p.x*.07,9.))-.5)*7.;
  col=mix(col,vec3(.175,.145,.255)+(noise(p*.2)-.5)*.03,smoothstep(nearHill-.7,nearHill+.7,p.y));
  col+=(hash(gl_FragCoord.xy)-.5)*.012;                       // hides banding
  gl_FragColor=vec4(col,1.);
}`;

const LAND_VERT = /* glsl */ `
varying vec3 vPos;
void main(){ vPos=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;

const LAND_FRAG = /* glsl */ `
${COMMON}
varying vec3 vPos;
float edgeOf(float x){ return -1.3-9.*smoothstep(1.5,7.,-x)+3.6*smoothstep(.6,2.4,x)+.35*sin(x*1.3); }
void main(){
  float straw=smoothstep(.3,-.6,vPos.z-edgeOf(vPos.x));
  float n=fbm(vPos.xz*vec2(1.6,.9)), fine=noise(vPos.xz*vec2(26.,7.));
  vec3 gold=mix(vec3(.30,.20,.25),vec3(.70,.49,.42),n*.7+fine*.4);
  gold=mix(gold,vec3(.29,.20,.30),smoothstep(-9.,-22.,vPos.z)*.55);
  vec3 col=mix(vec3(.085,.055,.14),gold,straw);
  col+=vec3(.16,.09,.24)*treeGlow(vPos)*(1.-straw*.5);
  gl_FragColor=vec4(col,1.);
}`;

const WATER_FRAG = /* glsl */ `
${COMMON}
varying vec3 vPos;
void main(){
  float a=W*uTime;
  float r=sin(vPos.z*2.6+3.*a+3.*noise(vPos.xz*.9))*.5+sin(vPos.z*4.4-5.*a+vPos.x*.8)*.3;
  float streak=noise(vec2(vPos.x*1.1+.4*sin(a),vPos.z*2.4+.4*cos(a)));
  vec3 col=mix(vec3(.37,.27,.38),vec3(.80,.59,.56),smoothstep(.2,.95,streak+.2*r));
  col=mix(col,vec3(.62,.42,.80),.5*exp(-pow((vPos.x-.9)/1.3,2.)));
  gl_FragColor=vec4(col,1.);
}`;

/* Shared by the lavender and the straw grass: one upright card per plant. */
const PLANT_VERT = /* glsl */ `
${COMMON}
attribute vec3 aPos;
attribute vec4 aLook;   // height, width, tint, atlas column
varying vec2 vUv; varying float vTint, vCol, vGlow; varying vec3 vPos;
void main(){
  vUv=uv; vTint=aLook.z; vCol=aLook.w;
  float h=uv.y, bend=h*h;
  float gust=wind(aPos.xz)+.18*sin(14.*W*uTime+aLook.z*40.);
  vec2 away=aPos.xz-uHand.xy;
  float near=exp(-dot(away,away)*.55)*uHand.z;
  vec2 push=normalize(away+.001)*near*.85;
  vec3 p=aPos;
  p.x+=(uv.x-.5)*aLook.y+(gust*.16+.05+(aLook.z-.5)*.22+push.x)*bend*aLook.x*1.3;
  p.z+=(push.y+gust*.05)*bend*aLook.x;
  p.y+=h*aLook.x*(1.-.35*near-.03*gust*gust);
  vPos=p; vGlow=treeGlow(p);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const LAVENDER_FRAG = /* glsl */ `
${COMMON}
uniform sampler2D uSprig;
varying vec2 vUv; varying float vTint, vCol, vGlow; varying vec3 vPos;
void main(){
  vec4 s=texture2D(uSprig,vec2((vUv.x+vCol)/4.,vUv.y));
  float a=clamp((s.a-.42)/max(fwidth(s.a),.0001)+.5,0.,1.);
  if(a<.04) discard;
  // Light rakes over the crest on the left and falls away toward the viewer.
  float crest=exp(-pow((vPos.x+7.4)/2.6,2.))*exp(-pow((vPos.z-1.)/4.5,2.));
  float back=smoothstep(8.,-1.,vPos.z);
  float patchy=fbm(vPos.xz*.55);
  float lit=.10+.30*back+.62*vGlow+.55*crest+.30*(patchy-.45);
  lit*=1.-.5*smoothstep(2.5,8.,vPos.x);
  lit=clamp(lit*(.55+.6*vTint),0.,1.);
  vec3 dark=mix(vec3(.105,.065,.175),vec3(.20,.125,.33),vTint);
  vec3 body=mix(vec3(.43,.28,.68),vec3(.55,.36,.74),vTint);
  vec3 tip=vec3(.85,.72,.97);
  vec3 col=mix(dark,body,smoothstep(0.,.55,lit));
  col=mix(col,tip,smoothstep(.5,1.,lit)*s.r);
  col*=.42+.78*s.r;
  col=mix(vec3(.10,.075,.13)+.12*lit,col,s.g);                // stems
  col*=mix(.38,1.08,smoothstep(.05,.75,vUv.y));               // shade between the plants
  gl_FragColor=vec4(col,a);
}`;

const STRAW_FRAG = /* glsl */ `
${COMMON}
varying vec2 vUv; varying float vTint, vCol, vGlow; varying vec3 vPos;
void main(){
  float x=abs(vUv.x-.5)*2.;
  float strand=abs(fract(vUv.x*4.+vUv.y*(vTint-.5)*1.4)-.5)*2.;
  float a=smoothstep(.55,.25,strand+vUv.y*.35)*step(x,1.-vUv.y*.4);
  if(a<.3) discard;
  float n=fbm(vPos.xz*vec2(.5,.35));
  vec3 col=mix(vec3(.27,.18,.24),vec3(.80,.56,.46),clamp(vUv.y*.5+n*1.5+vTint*.25-.65,0.,1.));
  col*=mix(1.,.72,smoothstep(3.,9.,vPos.x));
  col=mix(col,vec3(.33,.235,.34),smoothstep(-8.,-20.,vPos.z)*.45);
  col+=vec3(.1,.05,.18)*vGlow;
  gl_FragColor=vec4(col,a);
}`;

const SOLID_VERT = /* glsl */ `
${COMMON}
attribute float aAlong;
uniform float uSway;
varying vec3 vPos, vNormal2; varying vec2 vUv; varying float vAlong;
void main(){
  vUv=uv; vAlong=aAlong; vPos=position; vNormal2=normal;
  vec3 p=mix(position,sway(position),uSway);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const BARK_FRAG = /* glsl */ `
${COMMON}
varying vec3 vPos, vNormal2; varying vec2 vUv; varying float vAlong;
void main(){
  vec3 n=normalize(vNormal2);
  // Long fibres that wind around the trunk.
  float twist=vUv.x*22.+vAlong*3.2+2.2*noise(vec2(vUv.x*6.,vAlong*2.));
  float fibre=.5+.5*sin(twist*2.);
  float grain=fibre*.6+.4*noise(vec2(twist*3.,vAlong*9.));
  float key=max(0.,dot(n,normalize(vec3(-.75,.45,.5))));
  float rim=max(0.,dot(n,normalize(vec3(.7,.3,.35))));
  vec3 col=mix(vec3(.105,.07,.115),vec3(.30,.20,.25),grain);
  col*=.45+1.35*key;
  col+=vec3(.42,.27,.33)*key*key*grain*.85*smoothstep(.9,-1.6,vPos.y+vPos.x*.4);
  col+=vec3(.15,.09,.25)*rim*.5;
  col+=vec3(.20,.10,.36)*max(0.,n.y)*.45;
  // Fallen petals catch on top of the root.
  float speck=step(.80,noise(vPos.xy*21.))*smoothstep(.15,.75,n.y)*smoothstep(-.6,-1.4,vPos.y);
  col=mix(col,vec3(.80,.62,.92),speck*.75);
  gl_FragColor=vec4(col,1.);
}`;

const ROCK_FRAG = /* glsl */ `
${COMMON}
varying vec3 vPos, vNormal2; varying vec2 vUv; varying float vAlong;
void main(){
  vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
  n=normalize(mix(n,normalize(vNormal2),.35));
  float grain=fbm(vPos.xy*vec2(3.,9.)+vPos.z), fine=noise(vPos.xy*34.);
  float key=max(0.,dot(n,normalize(vec3(-.6,.62,.5))));
  vec3 col=mix(vec3(.085,.065,.115),vec3(.36,.285,.35),key*(.45+.8*grain));
  col+=vec3(.27,.17,.16)*pow(key,3.)*.55;
  col+=vec3(.20,.12,.34)*treeGlow(vPos)*(.25+max(0.,n.y));
  col*=.8+.4*fine;
  gl_FragColor=vec4(col,1.);
}`;

const LEAF_VERT = /* glsl */ `
${COMMON}
attribute vec3 aPos;
attribute vec4 aTurn;
attribute vec4 aLook;   // size, tint, phase, light
varying float vTint, vLight, vFacing, vVein;
vec3 spin(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){
  float f=sin(7.*W*uTime+aLook.z*6.283-aPos.x*1.2)*.6+sin(13.*W*uTime+aLook.z*17.)*.4;
  vec4 q=normalize(aTurn+vec4(.13*f,.05*f,.10*f,0.));
  vec3 n=spin(q,normalize(vec3(-position.x*3.,0.,1.)));
  vec3 p=sway(aPos)+spin(q,position*aLook.x)+vec3(.012,.008,0.)*f;
  vTint=aLook.y; vLight=aLook.w; vVein=uv.y;
  vFacing=abs(dot(n,normalize(vec3(-.45,.5,.74))));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const LEAF_FRAG = /* glsl */ `
varying float vTint, vLight, vFacing, vVein;
void main(){
  float l=clamp(vLight*(.42+.75*vFacing)+(vTint-.5)*.45,0.,1.);
  vec3 col=mix(vec3(.17,.09,.36),vec3(.44,.26,.80),smoothstep(0.,.42,l));
  col=mix(col,vec3(.69,.50,.98),smoothstep(.36,.74,l));
  col=mix(col,vec3(.94,.86,1.),smoothstep(.76,1.05,l));
  gl_FragColor=vec4(col*(.88+.17*vVein),1.);
}`;

const PETAL_VERT = /* glsl */ `
${COMMON}
attribute vec3 aPos;
attribute vec4 aLook;   // size, tint, phase, trips per loop
varying float vTint, vFade;
void main(){
  float t=fract(uTime/${LOOP.toFixed(1)}*aLook.w+aLook.z), a=6.283*(aLook.z+t*3.);
  vec3 p=aPos+vec3(t*(4.2+3.*aLook.y),-2.6*t*t-.4*t+.28*sin(a),1.5*sin(a*.5)*t);
  float r=a*2.+aLook.z*9.;
  vec3 c=vec3(position.x*cos(r)-position.y*sin(r)*.55,position.x*sin(r)+position.y*cos(r)*.55,position.z);
  vTint=aLook.y; vFade=smoothstep(0.,.08,t)*smoothstep(1.,.82,t);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+c*aLook.x*vFade,1.);
}`;

const PETAL_FRAG = /* glsl */ `
varying float vTint, vFade;
void main(){ gl_FragColor=vec4(mix(vec3(.25,.15,.42),vec3(.84,.70,1.),vTint),1.); }`;

/* Soft light: the bloom in the canopy, and the motes that hang around it. */
const LIGHT_VERT = /* glsl */ `
${COMMON}
attribute vec3 aPos;
attribute vec4 aLook;   // size, strength, phase, 1 for a mote
varying vec2 vUv; varying float vPower;
void main(){
  vUv=uv*2.-1.;
  float a=W*uTime, ph=aLook.z*6.283;
  vec3 p=mix(sway(aPos),aPos+vec3(.35*sin(a+ph),.3*sin(2.*a+ph*2.),.2*cos(a+ph)),aLook.w);
  vPower=aLook.y*mix(.9+.1*sin(2.*a+ph),pow(.5+.5*sin((2.+floor(aLook.z*3.))*a+ph*3.),2.),aLook.w);
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.)+vec4(position.xy*aLook.x,0.,0.));
}`;

const LIGHT_FRAG = /* glsl */ `
varying vec2 vUv; varying float vPower;
void main(){
  float d=1.-min(1.,length(vUv));
  gl_FragColor=vec4(vec3(.64,.42,1.)*d*d*(3.-2.*d)*vPower,1.);
}`;

/** Four lavender heads. Red is brightness, green tells flower from stem. */
function sprigs() {
  const W = 128, H = 512, c = document.createElement("canvas"), rnd = seeded(5);
  c.width = W * 4;
  c.height = H;
  const g = c.getContext("2d")!;
  for (let k = 0; k < 4; k++) {
    const mid = W * (k + 0.5);
    g.strokeStyle = "rgb(120,0,0)";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(mid, H);
    g.lineTo(mid, 60);
    g.stroke();
    const top = 14 + rnd() * 26, foot = 300 + rnd() * 90;
    for (let y = foot; y > top; y -= 21) {
      const t = (foot - y) / (foot - top), wide = 7 + 25 * Math.pow(1 - t, 0.7) * Math.min(1, 0.55 + t * 2.4);
      for (let i = 0; i < 6; i++) {
        const u = rnd() * 2 - 1, v = Math.round(105 + 150 * (0.35 * t + 0.65 * rnd()));
        g.fillStyle = `rgb(${v},255,0)`;
        g.beginPath();
        g.ellipse(mid + u * wide, y + (rnd() - 0.5) * 13 - Math.abs(u) * 5, 4.5 + rnd() * 2.5, 8 + rnd() * 4, u * 0.9, 0, 7);
        g.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

type Limb = [px: number, py: number, radius: number, z?: number][];

/* The trunk lies along the ground, rears up to the right, then throws its crown back over to the left. */
const TRUNK: Limb = [
  [343, 303, 13], [358, 292, 20], [378, 279, 25], [400, 267, 23], [419, 253, 18], [431, 236, 13], [434, 217, 10.5],
  [427, 201, 8.6], [416, 187, 7.2], [408, 171, 5.6], [402, 155, 4], [394, 137, 2.8], [383, 120, 1.8],
];
const LIMBS: Limb[] = [
  [[415, 188, 5], [398, 189, 3.8], [381, 193, 2.8, 0.3], [366, 204, 2, 0.5], [354, 222, 1.4, 0.6], [347, 246, 0.8, 0.6]],
  [[407, 170, 4.4], [388, 158, 3.6, -0.2], [362, 146, 3, -0.3], [333, 137, 2.5, -0.2], [303, 138, 2.1], [277, 153, 1.7, 0.2], [255, 180, 1.3, 0.3], [240, 212, 0.9, 0.3], [236, 236, 0.6, 0.3]],
  [[396, 143, 3], [376, 122, 2.4, 0.3], [350, 106, 1.9, 0.5], [326, 94, 1.4, 0.4], [306, 86, 0.8, 0.3]],
  [[333, 137, 2.1, -0.2], [318, 158, 1.7, 0.3], [302, 184, 1.4, 0.6], [288, 212, 1.1, 0.7], [276, 243, 0.7, 0.7]],
  [[362, 146, 2, -0.3], [346, 166, 1.6, -0.6], [332, 192, 1.2, -0.8], [322, 222, 0.8, -0.8]],
  [[303, 138, 1.6], [286, 126, 1.2, -0.3], [268, 126, 0.8, -0.4]],
  [[350, 106, 1.5, 0.5], [336, 116, 1.2, 0.8], [312, 116, 0.8, 0.9], [288, 118, 0.6, 0.9]],
  [[412, 180, 3.4], [421, 164, 2.6, 0.2], [432, 153, 1.9, 0.3], [448, 148, 1.3, 0.3], [470, 141, 0.7, 0.3]],
  [[424, 160, 1.9, 0.2], [430, 143, 1.4], [431, 126, 0.9], [430, 112, 0.5]],
];

type Tube = { pos: number[]; nor: number[]; uv: number[]; along: number[]; idx: number[] };

/** A tapering tube through the points. `gnarl` swells it unevenly, as old wood grows. */
function addTube(out: Tube, points: THREE.Vector3[], radii: number[], segs: number, sides: number, gnarl = 0) {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  const n = points.length - 1, first = out.pos.length / 3;
  const front = new THREE.Vector3(0, 0, 1), p = new THREE.Vector3(), tan = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
  const length = curve.getLength();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, u = t * n, k = Math.min(n - 1, Math.floor(u));
    const r = THREE.MathUtils.lerp(radii[k], radii[k + 1], u - k);
    curve.getPoint(t, p);
    curve.getTangent(t, tan);
    a.crossVectors(front, tan).normalize();
    b.crossVectors(tan, a);
    for (let j = 0; j <= sides; j++) {
      const s = (j / sides) * Math.PI * 2;
      const lump = 1 + gnarl * (0.1 * Math.sin(s * 5 + t * 14) + 0.07 * Math.sin(s * 3 - t * 21) + 0.05 * Math.sin(s * 9 + t * 30));
      dir.copy(a).multiplyScalar(Math.cos(s)).addScaledVector(b, Math.sin(s));
      out.pos.push(p.x + dir.x * r * lump, p.y + dir.y * r * lump, p.z + dir.z * r * lump);
      out.nor.push(dir.x, dir.y, dir.z);
      out.uv.push(j / sides, t);
      out.along.push(t * length);
      if (i < segs && j < sides) {
        const q = first + i * (sides + 1) + j;
        out.idx.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1);
      }
    }
  }
  return curve;
}

function solid(t: Tube) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(t.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(t.nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(t.uv, 2));
  g.setAttribute("aAlong", new THREE.Float32BufferAttribute(t.along, 1));
  g.setIndex(t.idx);
  return g;
}

/* Where each boulder rests, how far it stands out of the ground, its half-size and its lean. */
const ROCKS: [x: number, z: number, lift: number, size: [number, number, number], tilt: number][] = [
  [-5.7, 3, 0.32, [1.15, 0.72, 0.7], -0.2], [-4.35, 3.5, 0.2, [0.62, 0.46, 0.5], 0.12], [-6.5, 2.7, 0.3, [0.6, 0.8, 0.5], 0.35],
  [-3.6, -3.4, 0.3, [1.2, 0.42, 0.6], -0.06], [-2.2, -3, 0.2, [0.7, 0.34, 0.5], 0.1],
  [5.6, 1.6, 0.35, [1.75, 0.52, 0.8], -0.05], [4.5, 1.9, 0.3, [0.7, 0.46, 0.6], 0.12],
  [1.35, -0.1, 0.12, [0.72, 0.42, 0.5], 0.1], [2.05, 0.1, 0.05, [0.4, 0.3, 0.4], -0.1],
];
/** True on, or just in front of, a boulder. */
const onRock = (x: number, z: number) =>
  ROCKS.some(([rx, rz, , [sx, , sz]]) => ((x - rx) / (sx * 0.95)) ** 2 + ((z - rz - 0.35) / (sz + 0.55)) ** 2 < 1);

/** Copies one small shape many times. Every copy is placed by its own attributes, in the vertex shader. */
function copies(shape: THREE.BufferGeometry, data: Record<string, [values: number[], size: number]>) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = shape.index;
  g.setAttribute("position", shape.attributes.position);
  g.setAttribute("uv", shape.attributes.uv);
  for (const [name, [values, size]] of Object.entries(data)) {
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size));
  }
  return g;
}

function growTree(rnd: () => number, leavesPerTwig: number) {
  const wood: Tube = { pos: [], nor: [], uv: [], along: [], idx: [] };
  const spot = ([px, py, , z = 0]: Limb[number]) => at(px, py, z);
  const thick = (l: Limb) => l.map(([, , r]) => r / 41.4);
  addTube(wood, TRUNK.map(spot), thick(TRUNK), 90, 26, 1);

  const pos: number[] = [], turn: number[] = [], look: number[] = [];
  const bell = () => (rnd() + rnd() + rnd()) * 2 - 3;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  LIMBS.forEach((limb, li) => {
    const curve = addTube(wood, limb.map(spot), thick(limb), 34, 8, 0.4);
    const small = li >= 7;
    const from0 = small ? 0.38 : [0.5, 0.42, 0.25, 0.2, 0.35, 0.1, 0.1][li];
    const twigs = Math.round(curve.getLength() * (small ? 13 : [7, 20, 22, 17, 9, 24, 20][li]));
    for (let i = 0; i < twigs; i++) {
      const t = from0 + rnd() * (1 - from0);
      const from = curve.getPoint(t);
      const reach = small ? 0.16 : 0.15 + 0.26 * Math.sin(Math.PI * Math.min(1, t + 0.1));
      const tip = from.clone().add(new THREE.Vector3(bell() * reach, bell() * reach * 0.85 + 0.03, bell() * reach * 1.1));
      if (i % 2 === 0) addTube(wood, [from, from.clone().lerp(tip, 0.5).add(new THREE.Vector3(0, 0.04, 0)), tip], [0.014, 0.01, 0.005], 3, 3);
      const sheet = tip.x * 41.4 + 367;
      // Brightest through the left of the crown, in shadow on the right-hand limb.
      const light = (0.88 - 0.6 * smooth(385, 432, sheet)) * (0.72 + 0.28 * smooth(-0.9, 0.7, tip.z)) * (0.42 + rnd() * 0.72);
      for (let k = 0; k < leavesPerTwig; k++) {
        const s = 0.085;
        pos.push(tip.x + bell() * s, tip.y + bell() * s, tip.z + bell() * s);
        q.setFromEuler(e.set((rnd() - 0.5) * 2.2, (rnd() - 0.5) * 2.2, rnd() * 6.283));
        turn.push(q.x, q.y, q.z, q.w);
        look.push(0.1 + rnd() * 0.08, rnd(), rnd(), light);
      }
    }
  });
  return { wood: solid(wood), leaves: { aPos: [pos, 3], aTurn: [turn, 4], aLook: [look, 4] } as Record<string, [number[], number]> };
}

/** A weathered boulder: a sphere cut by random planes, then roughened. */
function rock(rnd: () => number, center: THREE.Vector3, size: [number, number, number], tilt: number) {
  const g = new THREE.IcosahedronGeometry(1, 14), p = g.attributes.position, v = new THREE.Vector3();
  const cuts = Array.from({ length: 15 }, () => ({ n: new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 0.7, rnd() * 2 - 1).normalize(), d: 0.5 + rnd() * 0.32 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const { n, d } of cuts) {
      const over = v.dot(n) - d;
      if (over > 0) v.addScaledVector(n, -over * 0.93);
    }
    v.multiplyScalar(1 + 0.035 * Math.sin(v.x * 11 + v.y * 9) + 0.02 * Math.sin(v.y * 19 + v.z * 13 + v.x * 5));
    v.set(v.x * size[0], v.y * size[1], v.z * size[2]).applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt).add(center);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  g.setAttribute("aAlong", new THREE.Float32BufferAttribute(new Float32Array(p.count), 1));
  return g;
}

function start(host: HTMLDivElement) {
  // An opaque canvas, or the soft edges of the plants would let the page show through.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" });
  if (!context) return; // No WebGL: the wrapper's gradient stays.
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.appendChild(canvas);

  const light = host.clientWidth < 640;
  const rnd = seeded(20);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const shared = { uTime: { value: 0 }, uHand: { value: new THREE.Vector3(0, 0, 0) } };
  const sky = { uHalf: { value: new THREE.Vector2(9, 5) }, uShift: { value: 0 } };
  const trash: { dispose(): void }[] = [];

  function add(geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) {
    const { uniforms, ...rest } = extra;
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms }, side: THREE.DoubleSide, ...rest });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    trash.push(geometry, material);
    return mesh;
  }

  /* ── sky, land, water ── */
  const tri = new THREE.BufferGeometry();
  tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  // Drawn after the solid things, so hidden sky costs nothing.
  add(tri, SKY_VERT, SKY_FRAG, { uniforms: sky, depthWrite: false }).renderOrder = 5;

  const land = new THREE.PlaneGeometry(64, 46, 150, 130);
  const lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getY(i) - 7;
    lp.setXYZ(i, x, ground(x, z), z);
  }
  add(land, LAND_VERT, LAND_FRAG);

  const pond = new THREE.PlaneGeometry(10, 15);
  pond.rotateX(-Math.PI / 2);
  pond.translate(3.8, -2.7, -4);
  add(pond, LAND_VERT, WATER_FRAG);

  /* ── plants ── */
  const card = new THREE.PlaneGeometry(1, 1, 1, 5);
  trash.push(card);
  /** Scatters plants over what the camera can see, evenly by area. */
  function sow(count: number, near: number, far: number, keep: (x: number, z: number) => boolean, look: (x: number, z: number) => number[]) {
    const pos: number[] = [], looks: number[] = [];
    const a = (DIST - near) ** 2, b = (DIST - far) ** 2;
    for (let i = 0; i < count; i++) {
      const d = Math.sqrt(a + (b - a) * rnd()), z = DIST - d, x = (rnd() * 2 - 1) * (d * TAN * 2.5 + 0.6);
      if (!keep(x, z)) continue;
      pos.push(x, ground(x, z) - 0.03, z);
      looks.push(...look(x, z));
    }
    return { aPos: [pos, 3], aLook: [looks, 4] } as Record<string, [number[], number]>;
  }
  const sprig = sprigs();
  trash.push(sprig);
  // Three metres of field at the front, where the plants are largest, is thinner than the crest behind it.
  const lavender = sow(light ? 45000 : 105000, 12, -11, (x, z) => z > edge(x) + rnd() * 0.5 && !onRock(x, z), (x, z) => {
    const h = (0.36 + rnd() * rnd() * 0.42) * (z < -2 ? 0.85 : 1);
    return [h * (1 - 0.35 * smooth(1, 3, x) * smooth(5, 1, z)), h * 0.2, rnd(), Math.floor(rnd() * 4)];
  });
  add(copies(card, lavender), PLANT_VERT, LAVENDER_FRAG, { uniforms: { uSprig: { value: sprig } }, alphaToCoverage: true });
  const straw = sow(light ? 9000 : 20000, -1, -19, (x, z) => z < edge(x) + 0.3 && !onRock(x, z) && ground(x, z) > -2.68, () => {
    const h = 0.2 + rnd() * 0.24;
    return [h, 0.2 + rnd() * 0.12, rnd(), 0];
  });
  add(copies(card, straw), PLANT_VERT, STRAW_FRAG);

  /* ── rocks ── */
  const still = { uSway: { value: 0 } };
  for (const [x, z, lift, size, tilt] of ROCKS) {
    add(rock(rnd, new THREE.Vector3(x, ground(x, z) + lift, z), size, tilt), SOLID_VERT, ROCK_FRAG, { uniforms: still });
  }

  /* ── tree ── */
  const tree = growTree(rnd, light ? 14 : 22);
  add(tree.wood, SOLID_VERT, BARK_FRAG, { uniforms: { uSway: { value: 1 } } });
  // Two folded halves with a rounded tip.
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute("position", new THREE.Float32BufferAttribute([0, -0.5, 0, 0.27, -0.08, 0.07, 0.2, 0.32, 0.05, 0, 0.5, 0, -0.2, 0.32, 0.05, -0.27, -0.08, 0.07], 3));
  leaf.setAttribute("uv", new THREE.Float32BufferAttribute([0.5, 0, 1, 0.4, 0.9, 0.8, 0.5, 1, 0.1, 0.8, 0, 0.4], 2));
  leaf.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  trash.push(leaf);
  add(copies(leaf, tree.leaves), LEAF_VERT, LEAF_FRAG);

  /* ── loose petals ── */
  const pp: number[] = [], pl: number[] = [];
  for (let i = 0; i < 90; i++) {
    const p = at(235 + rnd() * 215, 95 + rnd() * 140, (rnd() - 0.5) * 2);
    pp.push(p.x, p.y, p.z);
    pl.push(0.05 + rnd() * 0.06, rnd(), rnd(), rnd() < 0.3 ? 2 : 1);
  }
  add(copies(leaf, { aPos: [pp, 3], aLook: [pl, 4] }), PETAL_VERT, PETAL_FRAG);

  /* ── light ── */
  const gp: number[] = [], gl: number[] = [];
  const glow = (px: number, py: number, z: number, size: number, power: number, mote = 0) => {
    const p = at(px, py, z);
    gp.push(p.x, p.y, p.z);
    gl.push(size, power, rnd(), mote);
  };
  glow(300, 160, 1.2, 7.5, 0.1);
  glow(285, 140, 1.4, 3, 0.13);
  glow(265, 215, 1.4, 2.6, 0.13);
  glow(345, 120, 1.4, 2.6, 0.1);
  glow(335, 205, 1.4, 2.4, 0.07);
  glow(330, 300, 1, 6, 0.1);
  for (let i = 0; i < 70; i++) glow(200 + rnd() * 300, 90 + rnd() * 215, rnd() * 3 - 0.5, 0.07 + rnd() * 0.12, 0.5 + rnd() * 0.5, 1);
  add(copies(new THREE.PlaneGeometry(1, 1), { aPos: [gp, 3], aLook: [gl, 4] }), LIGHT_VERT, LIGHT_FRAG, {
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  }).renderOrder = 10;

  /* ── camera ── */
  let halfW = 9, halfH = 5, panX = 0, panY = 0, baseX = 0;
  function aim() {
    // Off-axis projection: the horizon sits below the middle without tilting the camera.
    const n = 0.1, k = n / DIST;
    camera.position.set(baseX + panX, EYE + panY, DIST);
    camera.projectionMatrix.makePerspective((-halfW - panX) * k, (halfW - panX) * k, (halfH * (1 - HORIZON) - panY) * k, (-halfH * (1 + HORIZON) - panY) * k, n, 80);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    // The sky is far away, so it follows the camera and hardly moves.
    sky.uHalf.value.set(halfW, halfH);
    sky.uShift.value = baseX - panX * 0.12;
  }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight), shape = w / h;
    // Wide boxes crop top and bottom; tall ones step back until the whole tree fits.
    halfH = shape > 2.3 ? 11.5 / shape : Math.max(5, 3.7 / shape);
    halfW = halfH * shape;
    baseX = -0.45 * smooth(1.5, 0.8, shape);
    renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2, 2560 / w));
    renderer.setSize(w, h, false);
    aim();
    draw();
  }
  const draw = () => renderer.render(scene, camera);

  /* ── pointer: the field parts around it and the view leans a little ── */
  const events = new AbortController();
  const aimAt = { x: 0, y: 0, on: 0, gx: 0, gz: 4 };
  const ray = new THREE.Vector3();
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    aimAt.x = inside ? x : 0;
    aimAt.y = inside ? y : 0;
    aimAt.on = 0;
    if (!inside) return;
    ray.set(x, y, 0.5).unproject(camera).sub(camera.position);
    if (ray.y > -0.001) return;
    // Walk down the ray to the field.
    let k = 0;
    for (let i = 0; i < 8; i++) k = (ground(camera.position.x + ray.x * k, DIST + ray.z * k) + 0.25 - camera.position.y) / ray.y;
    const z = DIST + ray.z * k;
    if (z < -12) return;
    aimAt.on = 1;
    aimAt.gx = camera.position.x + ray.x * k;
    aimAt.gz = z;
  }, { signal: events.signal, passive: true });

  /* ── clock ── */
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, seen = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-4 * dt);
    last = now;
    shared.uTime.value = (shared.uTime.value + dt) % LOOP;
    const hand = shared.uHand.value;
    if (hand.z < 0.02 && aimAt.on) hand.set(aimAt.gx, aimAt.gz, hand.z);
    hand.x += (aimAt.gx - hand.x) * ease * 1.6;
    hand.y += (aimAt.gz - hand.y) * ease * 1.6;
    hand.z += (aimAt.on - hand.z) * ease;
    panX += (aimAt.x * 0.4 - panX) * ease * 0.5;
    panY += (aimAt.y * 0.12 - panY) * ease * 0.5;
    aim();
    draw();
    raf = requestAnimationFrame(tick);
  }
  /** Runs only while it can be seen and motion is welcome. */
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    if (seen && !document.hidden && !motion.matches) raf = requestAnimationFrame(tick);
  }
  const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); });
  watch.observe(host);
  document.addEventListener("visibilitychange", sync, { signal: events.signal });
  motion.addEventListener("change", sync, { signal: events.signal });
  const box = new ResizeObserver(resize);
  box.observe(host);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    box.disconnect();
    events.abort();
    trash.forEach((t) => t.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

/**
 * Lilac Dusk — a bent old tree in glowing violet blossom, standing in a
 * lavender field after sunset. Every plant, leaf, rock and petal is built in
 * code with Three.js; there are no models or image files.
 *
 * Fills any positioned box. Move the cursor through the field to part it.
 */
export default function LilacDusk({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => start(ref.current!), []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{ position: "absolute", inset: 0, overflow: "hidden", background: "linear-gradient(#3f3a63, #9b87b5 62%, #2a1c42 72%, #150e24)" }}
    />
  );
}
