"use client";

import { useEffect, useRef } from "react";
import stage, { type Scene } from "./scenes/Stage";

const LOOP = 8;

/** The lie of the land, in pixels of a 1600 × 900 frame: where the river's banks run, row by row, and the skyline. */
const LAND = `
uniform vec2 uSpan; uniform vec3 uHand; uniform float uTime;
const float TAU=6.2831853;
const float LEFT[33]=float[33](846.,861.,830.,770.,732.,742.,789.,842.,865.,839.,769.,677.,586.,518.,483.,483.,515.,571.,635.,695.,738.,753.,735.,684.,606.,506.,394.,277.,156.,59.,0.,-110.,-230.);
const float RIGHT[33]=float[33](850.,872.,851.,806.,790.,824.,898.,976.,1021.,1024.,990.,932.,872.,834.,833.,875.,950.,1049.,1157.,1256.,1339.,1397.,1425.,1424.,1399.,1350.,1290.,1225.,1163.,1109.,1078.,1058.,1050.);
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// The two banks at a height, and how far they shift from one pixel row to the next.
vec4 banks(float y){
  float k=clamp((y-404.)/16.,0.,31.999); int i=int(k); float f=k-float(i);
  int a=max(i-1,0), b=i, c=min(i+1,32), d=min(i+2,32);
  vec2 A=vec2(LEFT[a],RIGHT[a]),B=vec2(LEFT[b],RIGHT[b]),C=vec2(LEFT[c],RIGHT[c]),D=vec2(LEFT[d],RIGHT[d]);
  vec2 p=C-A, q=2.*A-5.*B+4.*C-D, r=3.*B-A-3.*C+D;
  return vec4(B+.5*f*(p+f*(q+f*r)),.5*(p+f*(2.*q+f*3.*r))/16.);
}
/** Where the turquoise begins, wandering a little. */
float current(float y,vec2 bank){
  float b=uTime*TAU/${LOOP}.;
  return mix(bank.x,bank.y,mix(.72,.50,smoothstep(645.,700.,y)))+(5.+y*.018)*(sin(b+y*.045)+.6*sin(b*2.-y*.083))*smoothstep(620.,760.,y);
}`;

const VALLEY = `${LAND}
in vec2 vUv; out vec4 color; uniform float uScale;
const float RIDGE[41]=float[41](275.,292.,283.,297.,313.,314.,329.,343.,364.,373.,376.,378.,378.,378.,372.,362.,362.,369.,382.,386.,378.,380.,391.,402.,405.,408.,400.,380.,377.,384.,369.,367.,373.,367.,355.,344.,342.,342.,317.,302.,300.);
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*noise(p); p=mat2(1.6,.9,-.9,1.6)*p+7.; a*=.5; } return s; }
float ridge(float x){
  float k=clamp(x/40.,0.,39.999); int i=int(k); float f=k-float(i); f=f*f*(3.-2.*f);
  return mix(RIDGE[i],RIDGE[i+1],f);
}
float skyline(float x){
  return ridge(x)+(noise(vec2(x*.055,3.))-.5)*8.+(noise(vec2(x*.16,9.))-.5)*3.2+(noise(vec2(x*.4,5.))-.5)*1.;
}
void main(){
  vec2 p=(vUv*2.-1.)*uSpan, px=vec2(800.+p.x*450.,450.-p.y*450.);
  float top=skyline(px.x), land=smoothstep(-.7/uScale,.7/uScale,px.y-top);
  if(land<=0.){ color=vec4(0.,0.,0.,1.); return; }
  // Sand: worn into long level streaks, finer with distance.
  float deep=max(px.y-ridge(px.x)+72.,30.), near=smoothstep(380.,900.,px.y);
  vec2 g=vec2((px.x-860.)/deep,220./deep);
  float broad=fbm(vec2(px.x*.0042,px.y*.0105)+3.), streak=fbm(vec2(g.x*2.6+broad*1.5,g.y*24.)), fine=fbm(vec2(g.x*11.,g.y*105.));
  float relief=streak-fbm(vec2(g.x*2.6+broad*1.5+.10,g.y*24.+.7));
  float lit=mix(1.,.66,near)*(.56+.76*broad+.30*(streak-.5)+.17*(fine-.5)+.26*relief);
  vec3 sand=vec3(.575,.432,.292)*lit;
  sand*=1.+.25*exp(-pow((px.y-top)/10.,2.));
  // The right side lies in shadow.
  float edge=mix(1035.,985.,smoothstep(380.,470.,px.y))+95.*smoothstep(560.,640.,px.y)+(broad-.5)*330.+130.*smoothstep(430.,385.,px.y);
  float dark=smoothstep(edge-70.,edge+125.,px.x);
  vec3 shade=mix(vec3(.082,.030,.022),vec3(.170,.100,.072),smoothstep(360.,520.,px.y))*(.62+.75*broad+.35*(streak-.5));
  sand=mix(sand,shade,dark);

  vec4 bank=banks(px.y); vec2 slope=sqrt(1.+bank.zw*bank.zw);
  float l=(px.x-bank.x)/slope.x, r=(bank.y-px.x)/slope.y, in_=min(l,r);
  float start=smoothstep(405.,416.,px.y), wet=smoothstep(-.6/uScale,.6/uScale,in_)*start, off=max(-in_,0.);
  float bright=smoothstep(405.,455.,px.y)*mix(1.,.30,smoothstep(545.,760.,px.y)), pulse=1.+.10*sin(uTime*TAU/${LOOP}.*2.-px.y*.021);
  // Amber spill along the banks.
  vec3 amber=vec3(1.,.50,.17)*(.62*exp(-off/7.)+.42*exp(-off/26.)*bright+.055*exp(-off/90.)*bright)*mix(.50,1.,bright)*pulse*start;
  sand=1.-(1.-sand)*(1.-min(amber,1.));

  // The river: molten at the far bends, sand-gold up close, with the turquoise along its right side.
  float melt=smoothstep(735.,505.,px.y);
  vec3 gold=mix(vec3(.560,.415,.290)*(.80+.42*streak+.18*fine),vec3(.99,.90,.67),melt*melt*.94);
  float edgeAt=current(px.y,bank.xy)+(fbm(vec2(px.x*.02,px.y*.05))-.5)*60.;
  float teal=smoothstep(-34.,30.,px.x-edgeAt)*smoothstep(600.,705.,px.y);
  float ripple=noise(vec2(g.x*16.,g.y*60.)+vec2(cos(uTime*TAU/${LOOP}.),sin(uTime*TAU/${LOOP}.))*.6);
  gold=mix(gold,vec3(.165,.525,.495)*(.90+.18*ripple),teal);
  gold+=vec3(1.,.45,.12)*.34*exp(-max(in_,0.)/5.)*mix(1.,.5,teal);
  vec3 c=mix(sand,gold,wet);
  vec2 h=px-vec2(800.+uHand.x*450.,450.-uHand.y*450.);
  c*=1.+uHand.z*.30*exp(-dot(h,h)/42000.);
  color=vec4(c*land+(hash(gl_FragCoord.xy)-.5)*.010*land,1.);
}`;

/** Glitter, scattered evenly over the ground the river covers, so it crowds together with distance. */
const GLITTER = `${LAND}
uniform float uScale; out vec3 vColor;
vec4 rand(float n){ vec4 q=fract(vec4(n)*vec4(.1031,.1030,.0973,.1099)+vec4(.11,.37,.59,.83)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
void main(){
  float id=float(gl_VertexID); vec4 a=rand(id+31.), b=rand(id+7001.);
  // Each point lives a short life, drifting downstream, then starts again. A whole number of lives per loop.
  float life=fract(a.z+uTime/${LOOP}.*(2.+floor(b.x*3.))), glow=sin(3.14159*life); glow*=glow;
  float far=pow(a.y,.74), y=mix(908.,412.,far); float size=mix(1.75,.62,smoothstep(900.,470.,y));
  y+=(life-.5)*mix(46.,5.,smoothstep(900.,430.,y));
  vec4 bank=banks(y); float x=mix(bank.x,bank.y,.004+.992*a.x);
  // It flashes as it turns in the light.
  float wink=.35+1.3*pow(.5+.5*sin(TAU*(uTime/${LOOP}.*(3.+floor(b.z*6.))+b.w)),4.);
  float teal=smoothstep(-20.,30.,x-current(y,bank.xy))*smoothstep(610.,700.,y);
  float big=pow(a.w,9.); vec2 px=vec2(x,y), h=px-vec2(800.+uHand.x*450.,450.-uHand.y*450.);
  float power=glow*wink*mix(.95,.62,smoothstep(600.,900.,y))*(1.+uHand.z*1.6*exp(-dot(h,h)/26000.));
  if(teal>.5&&b.y>mix(.75,.20,smoothstep(690.,770.,y))) power*=.12;
  vColor=mix(vec3(1.,.87,.58),mix(vec3(1.,.95,.80),vec3(.62,1.,.86),teal*.8),.35+.65*teal)*power;
  gl_PointSize=max((size*(1.+1.5*big))*2.3*uScale,1.6);
  gl_Position=vec4(vec2(px.x-800.,450.-px.y)/450./uSpan,0.,1.);
}`;
const DOT = `in vec3 vColor; out vec4 color; void main(){ float d=length(gl_PointCoord*2.-1.); color=vec4(vColor*(smoothstep(.62,.18,d)+.22*smoothstep(1.,.2,d)),1.); }`;

const FINISH = `
in vec2 vUv; out vec4 color; uniform sampler2D uLight;
vec3 soft(float lod){ vec2 o=exp2(lod)*.5/vec2(textureSize(uLight,0)); return .25*(textureLod(uLight,vUv+o,lod)+textureLod(uLight,vUv-o,lod)+textureLod(uLight,vUv+vec2(o.x,-o.y),lod)+textureLod(uLight,vUv+vec2(-o.x,o.y),lod)).rgb; }
void main(){ vec3 c=textureLod(uLight,vUv,0.).rgb; c+=max(soft(4.)-.62,0.)*vec3(.22,.13,.05)+max(soft(5.5)-.40,0.)*vec3(.20,.10,.03); color=vec4(c,1.); }`;

const SCENE: Scene = {
  loop: LOOP,
  build({ gl, light, pass, picture, into, cover, soften }) {
    const valley = pass(VALLEY), glitter = pass(DOT, GLITTER), finish = pass(FINISH), view = picture(light ? 1000 : 1920);
    const points = light ? 26000 : 52000;
    return ({ time, span, hand }) => {
      const land = { uSpan: span, uHand: hand, uTime: time, uScale: view().h / (900 * span[1]) };
      into(view());
      valley.use(land);
      cover();
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      glitter.use(land);
      gl.drawArrays(gl.POINTS, 0, points);
      gl.disable(gl.BLEND);
      soften(view());
      into(null);
      finish.use({ uLight: view().tex });
      cover();
    };
  },
};

/**
 * Aurum — a river of molten gold winding out of ochre hills under a black
 * sky. Fifty thousand points of glitter drift downstream, each flashing as it
 * turns in the light. WebGL2, no libraries.
 *
 * Fills any positioned box. The glitter flares under the cursor.
 */
export default function Aurum({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => stage(ref.current!, SCENE), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#010101" }} />;
}
