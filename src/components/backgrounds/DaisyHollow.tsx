"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Every movement fits a whole number of times into this many seconds, so a recording loops. */
const LOOP = 12;
/** Half the height of the view, one unit away. */
const TAN = 0.325;
const EYE = 1.1;
const SUN = new THREE.Vector3(0.8, 0.5, -0.28).normalize();
const MOUND = { x: 0, z: -13.6, r: 3.45, h: 1.42 };

/* ── the lie of the land ── */
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function height(x: number, z: number) {
  const d = -z, side = x - 1.6;
  // Slopes rise on both sides, the floor climbs to a ridge, and past that it all falls away.
  let y = 0.0155 * side * side * smooth(3, 11, d) + 2 * smooth(14, 32, d);
  y += 0.16 * Math.sin(x * 0.42 + 1) * Math.sin(z * 0.33) * smooth(6, 16, d);
  const over = Math.max(0, d - 27 - 0.12 * Math.abs(side));
  y -= 0.035 * over * over;
  const q = 1 - ((x - MOUND.x) ** 2 + (z - MOUND.z) ** 2) / MOUND.r ** 2;
  return q > 0 ? y + MOUND.h * Math.pow(q, 0.8) * (0.35 + 0.65 * smooth(0, 0.3, q)) : y;
}
function normal(x: number, z: number, out: THREE.Vector3) {
  const e = 0.12;
  return out.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
}
const up = new THREE.Vector3();
/** Sunlight reaching a spot, from its slope and whatever stands between it and the sun. */
function sunAt(x: number, z: number) {
  const y = height(x, z);
  let clear = 1;
  for (let i = 1; i < 11; i++) {
    const s = i * 0.55;
    clear = Math.min(clear, 1 - smooth(-0.12, 0.35, height(x + SUN.x * s, z + SUN.z * s) - y - SUN.y * s - 0.05));
  }
  return Math.max(0, normal(x, z, up).dot(SUN)) * clear;
}

/* ── shaders ── */
const SHARED = /* glsl */ `
uniform float uTime; uniform vec4 uHand;
const float W=${((2 * Math.PI) / LOOP).toFixed(7)};
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
// Gusts roll in from the right. Each term turns a whole number of times per loop.
float gust(vec2 p){
  float a=sin(p.x*.50+p.y*.28+W*uTime*2.), b=sin(p.x*1.15-p.y*.62+W*uTime*3.+1.7), c=sin(p.x*.21+p.y*.5+W*uTime+4.);
  return .5+.24*a+.14*b+.12*c;
}
// Soft shade from passing cloud.
float overcast(vec2 p){ return .80+.20*smoothstep(-.5,.5,sin(p.x*.19+p.y*.13+W*uTime)+.4*sin(p.y*.31-1.)); }
// Blur, kept in alpha. Only what is close to the lens has any.
float defocus(float d){ return smoothstep(1.42,.78,d); }
// The cursor parts whatever is under it.
vec4 part(vec4 clip,float loose){
  vec2 q=clip.xy/clip.w-uHand.xy; q.x*=uHand.w;
  float near=exp(-dot(q,q)*26.)*uHand.z*loose;
  clip.xy+=normalize(q+vec2(1e-4))*vec2(1./uHand.w,.55)*near*.075*clip.w;
  return clip;
}
`;

const BLADE_VERT = /* glsl */ `
${SHARED}
attribute vec3 aRoot; attribute vec4 aForm; attribute vec3 aLook;   // form: height, width, facing, lean. look: sun, tone, chance
varying float vUp; varying float vAcross; varying vec3 vLook; varying float vDeep; varying float vShine;
void main(){
  float t=position.y, h=aForm.x;
  vec2 face=vec2(cos(aForm.z),sin(aForm.z));
  float g=gust(aRoot.xz);
  float bend=.10+.36*g+.05*sin(W*uTime*(7.+floor(aLook.z*5.))+aLook.z*40.);
  vec2 lean=vec2(-bend,.10*g)+vec2(cos(aLook.z*44.),sin(aLook.z*44.))*aForm.w;
  float l=t*t*(1.4-.4*t);
  vec3 p=aRoot+vec3(lean.x*l*h,t*h*(1.-.32*dot(lean,lean)*t),lean.y*l*h);
  p.xz+=face*position.x*aForm.y*(1.-pow(t,1.7));
  vUp=t; vAcross=position.x*2.; vLook=vec3(aLook.x*overcast(aRoot.xz),aLook.yz); vDeep=-aRoot.z;
  vShine=smoothstep(.5,.95,g);
  gl_Position=part(projectionMatrix*viewMatrix*vec4(p,1.),t*t*(h>.3?1.:.5));
}`;
const GREENS = /* glsl */ `
vec3 grass(float t,float sun,float tone,float shine,float d){
  vec3 root=vec3(.030,.085,.014), leaf=mix(vec3(.10,.27,.035),vec3(.25,.42,.07),tone), tip=mix(vec3(.24,.46,.08),vec3(.53,.66,.20),tone);
  t=mix(t,.34+.66*t,smoothstep(6.,17.,d));                               // roots drop out of sight with distance
  vec3 c=mix(root,leaf,smoothstep(.02,.55,t)); c=mix(c,tip,smoothstep(.45,1.,t));
  float s=smoothstep(.02,.85,sun);
  c*=mix(vec3(.52,.68,.66),vec3(1.26,1.16,.92),s);
  c+=vec3(.36,.31,.05)*s*s*smoothstep(.25,1.,t)*(.40+.35*shine+.25*tone);     // light coming through the blade
  return mix(c,vec3(.66,.74,.50),.20*smoothstep(12.,36.,d));
}`;
const BLADE_FRAG = /* glsl */ `
${SHARED}${GREENS}
varying float vUp; varying float vAcross; varying vec3 vLook; varying float vDeep; varying float vShine;
void main(){
  vec3 c=grass(vUp,vLook.x,vLook.y,vShine,vDeep);
  c*=1.+.16*vAcross*smoothstep(7.,2.,vDeep);                           // a fold down the middle, close up
  gl_FragColor=vec4(c,defocus(vDeep));
}`;

const LAND_VERT = /* glsl */ `
attribute float aSun; varying float vSun; varying vec3 vPos;
void main(){ vSun=aSun; vPos=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const LAND_FRAG = /* glsl */ `
${SHARED}${GREENS}
varying float vSun; varying vec3 vPos;
void main(){
  float d=-vPos.z, far=smoothstep(6.,26.,d);
  float n=noise(vPos.xz*vec2(9.,5.));
  gl_FragColor=vec4(grass(mix(.10,.50,far)+.22*n,vSun*overcast(vPos.xz),.3+.4*noise(vPos.xz*.7),0.,d),defocus(d));
}`;

const HEAD = /* glsl */ `
${SHARED}
attribute vec3 aRoot; attribute vec4 aFace; attribute vec4 aTint; attribute vec3 aOwn; // face: direction and radius. own: height, sun, chance
// Where the flower's head has swung to.
vec3 headAt(){
  float g=gust(aRoot.xz), s=sin(W*uTime*(2.+floor(aOwn.z*3.))+aOwn.z*30.);
  vec2 sway=vec2(-.17*(g-.5)-.030*s,.045*sin(W*uTime*2.+aOwn.z*17.))*aOwn.x;
  return aRoot+vec3(sway.x,aOwn.x,sway.y);
}`;
const FLOWER_VERT = /* glsl */ `
${HEAD}
attribute vec3 aSpot;                                   // part, along, across
varying vec3 vSpot; varying vec3 vNorm; varying vec3 vPos; varying vec4 vTint; varying vec3 vOwn; varying vec2 vFlat;
void main(){
  vec3 f=normalize(aFace.xyz+vec3(-.16*(gust(aRoot.xz)-.5),0.,.05*sin(W*uTime*3.+aOwn.z*50.)));
  vec3 r=normalize(cross(f,vec3(.02,.1,1.))), k=cross(r,f);
  float spin=aOwn.z*6.283, c=cos(spin), s=sin(spin);
  mat3 basis=mat3(r*c+k*s,f,k*c-r*s);
  vec3 q=position;
  float open=mix(-.22,.62,fract(aOwn.z*7.31));          // some lie flat, some are still cupped
  if(aSpot.x<.5){ q.y+=open*aSpot.y*aSpot.y*.62; q.xz*=1.-.24*max(0.,open)*aSpot.y; }
  vec3 p=headAt()+basis*q*aFace.w;
  vSpot=aSpot; vNorm=basis*normal; vPos=p; vTint=aTint; vOwn=aOwn; vFlat=position.xz;
  gl_Position=part(projectionMatrix*viewMatrix*vec4(p,1.),.55);
}`;
const FLOWER_FRAG = /* glsl */ `
${SHARED}
varying vec3 vSpot; varying vec3 vNorm; varying vec3 vPos; varying vec4 vTint; varying vec3 vOwn; varying vec2 vFlat;
const vec3 SUN=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
void main(){
  vec3 eye=normalize(cameraPosition-vPos), n=normalize(vNorm); n*=sign(dot(n,eye)+1e-4);
  float d=-vPos.z, close=smoothstep(4.,1.6,d), day=mix(.55,1.,smoothstep(.05,.6,vOwn.y))*overcast(vPos.xz), lit=dot(n,SUN);
  vec3 c;
  if(vSpot.x<.5){
    float t=vSpot.y, a=vSpot.z;
    // Shallow grooves run the length of each petal.
    float groove=(.5+.5*cos(a*15.))*.6+(.5+.5*cos(a*33.+t*2.))*.4;
    lit+=(groove-.5)*.20*close;
    float through=max(0.,-lit)*.75;                      // sun behind a petal glows through it
    float l=smoothstep(-.45,.70,lit)+through*.75;
    c=vTint.rgb*mix(vec3(.69,.73,.83),vec3(1.12,1.07,.98),clamp(l,0.,1.));
    c*=mix(.70,1.,smoothstep(.10,.48,t));                // shade where petals meet
    c=mix(c,c*vec3(.95,.97,.70),smoothstep(.42,.18,t)*.7);
    c*=1.-.10*smoothstep(.72,1.,abs(a))*close;
    if(close>.01){                                       // dew
      vec2 g=vFlat*11.+vOwn.z*40., id=floor(g), o=vec2(hash(id),hash(id+31.))*.6+.2; vec2 q=fract(g)-o;
      float size=.10+.13*hash(id+7.), on=step(.80,hash(id+77.))*close*smoothstep(.3,.6,t);
      float bead=smoothstep(size,size*.7,length(q));
      c=mix(c,c*(.80+.35*smoothstep(-size,size,q.y-q.x)),bead*on);
      c+=vec3(1.,.97,.9)*on*smoothstep(size*.42,0.,length(q-vec2(.3,-.3)*size))*1.1;
    }
  } else if(vSpot.x<1.5){
    // The yellow middle: a packed dome of florets.
    vec2 g=vFlat*46.; float best=9.; vec2 near=vec2(0.);
    if(d<7.) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 i=floor(g)+vec2(x,y), v=i+.2+.6*vec2(hash(i),hash(i+9.))-g; float m=dot(v,v); if(m<best){best=m;near=v;} }
    float bump=d<7.?1.-smoothstep(.0,.55,best):.6;
    float l=smoothstep(-.4,.9,lit-(near.x*.5-near.y*.2)*step(best,8.)*.8);
    c=mix(vec3(.84,.50,.01),vec3(1.10,.86,.10),l)*(.70+.40*bump);
    c+=vec3(.32,.25,.05)*l*bump*bump;
    c*=mix(.80,1.,smoothstep(.29,.17,length(vFlat)));
  } else {
    c=mix(vec3(.10,.24,.04),vec3(.42,.60,.13),smoothstep(-.4,.8,lit));
  }
  c*=day;
  c=mix(c,vec3(.93,.87,.78),.14*smoothstep(14.,34.,d));
  gl_FragColor=vec4(c,defocus(d));
}`;
const STEM_VERT = /* glsl */ `
${HEAD}
varying vec3 vNorm; varying float vUp; varying float vSun; varying float vDeep;
void main(){
  float t=position.y; vec3 tip=headAt()-normalize(aFace.xyz)*aFace.w*.06;
  float crook=(aOwn.z-.5)*.34*aOwn.x;
  vec3 mid=vec3(crook,0.,0.)+vec3(mix(aRoot.x,tip.x,.35),mix(aRoot.y,tip.y,.62),mix(aRoot.z,tip.z,.35));
  vec3 p=mix(mix(aRoot,mid,t),mix(mid,tip,t),t);
  p.xz+=position.xz*aFace.w*mix(.060,.038,t);
  vNorm=normalize(vec3(position.x,0.,position.z)); vUp=t; vSun=aOwn.y; vDeep=-aRoot.z;
  gl_Position=part(projectionMatrix*viewMatrix*vec4(p,1.),t*t*.55);
}`;
const STEM_FRAG = /* glsl */ `
${SHARED}
varying vec3 vNorm; varying float vUp; varying float vSun; varying float vDeep;
void main(){
  float l=smoothstep(-.6,.9,dot(normalize(vNorm),normalize(vec3(.8,0.,.1))));
  vec3 c=mix(vec3(.13,.28,.05),vec3(.50,.68,.20),l)*mix(.45,1.,smoothstep(.1,.8,vUp))*mix(.65,1.,vSun);
  gl_FragColor=vec4(c,defocus(vDeep));
}`;

const GLINT_VERT = /* glsl */ `
${SHARED}
attribute vec2 aOwn; uniform float uPixels; varying float vLight; varying float vSoft;
void main(){
  vec3 p=position; float air=step(1.,aOwn.y), id=aOwn.x;
  // Dew sits still and twinkles. Pollen wanders.
  p+=air*vec3(.25*sin(W*uTime+id*40.)+.08*sin(W*uTime*2.+id*9.),.10*sin(W*uTime*2.+id*23.),.12*cos(W*uTime+id*31.));
  vec4 v=viewMatrix*vec4(p,1.); float d=-v.z;
  float wink=pow(.5+.5*sin(W*uTime*(2.+floor(id*4.))+id*70.),air>.5?1.5:5.);
  float blur=smoothstep(3.6,1.4,d);
  vSoft=blur; vLight=wink*mix(.95,.22,blur)*mix(1.,.42,air);
  gl_Position=projectionMatrix*v;
  gl_PointSize=uPixels*mix(.0028,.012+.010*fract(id*13.),blur);
}`;
const GLINT_FRAG = /* glsl */ `
varying float vLight; varying float vSoft;
void main(){ float r=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vec3(1.,.95,.74)*vLight*mix(smoothstep(1.,0.,r),smoothstep(1.,.78,r),vSoft),0.); }`;

const QUAD = /* glsl */ `varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`;
/* The clouds are painted on a fixed patch of sky, X -2 to 2 and Y 0 to 1.12, in half-heights of the frame. */
const PUFFS = [
  [-1.52, 0.88, 0.42, 0.11], [-1.08, 0.8, 0.48, 0.17], [-0.74, 0.63, 0.55, 0.2], [-0.4, 0.83, 0.27, 0.14], [-0.28, 0.5, 0.68, 0.21],
  [0.2, 0.72, 0.42, 0.18], [0.98, 0.68, 0.37, 0.25], [0.63, 0.58, 0.42, 0.16], [0.16, 0.44, 0.42, 0.16], [-0.5, 0.37, 0.5, 0.15],
  [-0.08, 0.26, 0.32, 0.17], [-1.28, 0.58, 0.3, 0.075], [0.5, 0.22, 0.6, 0.07], [0.64, 0.38, 0.17, 0.05], [-0.95, 0.42, 0.24, 0.055],
  [-1.66, 0.65, 0.13, 0.05], [1.54, 0.64, 0.12, 0.03], [1.34, 0.52, 0.11, 0.045], [1.7, 0.44, 0.24, 0.045], [-1.5, 0.45, 0.2, 0.035],
];
const CLOUD_FRAG = /* glsl */ `
${SHARED}
varying vec2 vUv; uniform vec4 uPuffs[${PUFFS.length}];
void main(){
  vec2 p=vec2(vUv.x*4.-2.,vUv.y*1.12);
  vec2 roll=vec2(cos(W*uTime),sin(W*uTime));
  vec2 warp=vec2(noise(p*4.+roll*.10),noise(p*4.+9.-roll*.10))-.5;
  vec2 w=p+warp*.035;
  float mass=-3.;
  for(int i=0;i<${PUFFS.length};i++){
    vec4 e=uPuffs[i]; float s=float(i);
    vec2 q=(w-e.xy-vec2(.018*sin(W*uTime+s*1.3),.006*cos(W*uTime+s)))/e.zw;
    q.y*=q.y<0.?1.45:1.;                                 // flatter below
    float m=1.-dot(q,q); mass=max(mass,m)+.10*max(0.,min(mass,m)+.4);
  }
  // Billows: rounded cells, smaller ones riding on larger, like cauliflower.
  float puff=0.,a=.52; vec2 b=w*vec2(5.4,7.2);
  for(int i=0;i<5;i++){
    vec2 g=floor(b), f=fract(b); float near=0.;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
      vec2 c=vec2(x,y), id=g+c; float h=hash(id+float(i)*17.);
      vec2 o=c+.5+.34*vec2(sin(6.283*h+W*uTime),cos(6.283*hash(id+3.7)+W*uTime))-f;
      near+=exp(-dot(o,o)*7.)*(.7+.6*h);                // summed, so the cells melt into each other
    }
    puff+=a*min(1.,near*.78); b=mat2(.8,.6,-.6,.8)*b*2.13+4.1; a*=.50;
  }
  gl_FragColor=vec4(mass*1.1+.16+(puff-.50)*1.75,puff,mass,1.);
}`;
const SKY_FRAG = /* glsl */ `
${SHARED}
varying vec2 vUv; uniform sampler2D uCloud; uniform vec2 uSpan;
vec2 onto(vec2 p){ return vec2((p.x+2.)/4.,p.y/1.12); }
float bulk(vec2 p){ vec4 s=texture2D(uCloud,onto(p)); return smoothstep(-.15,1.3,s.x)*.75+s.y*.30*smoothstep(-.1,.4,s.x); }
void main(){
  vec2 p=(vUv*2.-1.)*uSpan; p.y=max(p.y,.002);
  vec3 c=mix(vec3(.80,.88,.93),vec3(.40,.64,.85),smoothstep(.05,1.02,p.y));
  c=mix(c,vec3(.99,.86,.74),.55*smoothstep(.55,.0,p.y)*smoothstep(-1.9,1.2,p.x));
  float h=texture2D(uCloud,onto(p)).x, cover=smoothstep(-.16,.40,h), e=.014;
  // Wisps around the solid parts.
  float veil=smoothstep(-1.1,.1,h)*.20*noise(p*vec2(5.,11.));
  c=mix(c,vec3(.98,.93,.88),veil);
  float here=bulk(p);
  vec2 slope=vec2(bulk(p+vec2(e,0.))-bulk(p-vec2(e,0.)),bulk(p+vec2(0.,e))-bulk(p-vec2(0.,e)))/(2.*e);
  // Broad shape first, small billows on top of it.
  float f=.045; slope=slope*.55+vec2(bulk(p+vec2(f,0.))-bulk(p-vec2(f,0.)),bulk(p+vec2(0.,f))-bulk(p-vec2(0.,f)))/(2.*f)*.8;
  vec3 n=normalize(vec3(-slope*.17,1.));
  float lit=dot(n,normalize(vec3(.70,.62,.32)));
  // How much cloud lies toward the sun.
  float shade=0.; vec2 way=normalize(vec2(.78,.62));
  for(int i=1;i<=8;i++) shade+=smoothstep(-.1,.7,texture2D(uCloud,onto(p+way*float(i)*.030)).x);
  shade=exp(-shade*.24);
  float thin=1.-smoothstep(.0,.8,h);
  float l=clamp(-.06+.50*smoothstep(-.1,.95,lit)+.66*shade+.16*(texture2D(uCloud,onto(p)).y-.5)+.14*thin,0.,1.15);
  vec3 dark=mix(vec3(.70,.67,.71),vec3(.55,.61,.71),smoothstep(.1,.75,p.y)), warm=vec3(.90,.79,.75), pale=vec3(1.03,.95,.87);
  vec3 k=mix(dark,warm,smoothstep(.02,.74,l)); k=mix(k,pale,smoothstep(.40,1.04,l));
  c=mix(c,k,cover);
  gl_FragColor=vec4(c,0.);
}`;

/* A lens: every pixel gathers the light of neighbours whose own blur disc reaches it. */
const LENS_FRAG = /* glsl */ `
uniform sampler2D uScene; uniform vec2 uSize; varying vec2 vUv;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec4 here=texture2D(uScene,vUv);
  float reach=uSize.y*.019, k=float(TAPS), ahead=step(.02,here.a), start=hash(gl_FragCoord.xy)*6.283;
  // Two layers: what is close to the lens spreads over everything, and the rest stays sharp behind it.
  vec4 front=vec4(0.), back=vec4(here.rgb,1.)*1e-5;
  for(int i=0;i<TAPS;i++){
    float r=(float(i)+.5)/k, a=float(i)*2.39996+start;
    vec4 s=texture2D(uScene,vUv+vec2(cos(a),sin(a))*r*reach/uSize);
    if(s.a>=.02) front+=vec4(s.rgb,1.)*r*smoothstep(r-.06,r+.03,s.a)/(s.a*s.a);
    else back+=vec4(s.rgb,1.)*r;
  }
  vec3 behind=ahead>.5?back.rgb/back.a:here.rgb;         // behind a blurred petal, borrow what is around it
  vec3 c=mix(behind,front.rgb/max(front.a,1e-5),smoothstep(0.,.92,front.a*2./k)*step(1e-4,front.a));
  c+=vec3(.10,.065,.025)*exp(-dot((vUv-vec2(1.05,.72))*vec2(1.1,1.5),(vUv-vec2(1.05,.72))*vec2(1.1,1.5))*2.2);   // sun haze
  c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.07);
  vec2 q=vUv-.5; c*=1.-.30*dot(q,q);
  vec3 over=max(c-.78,0.); c=min(c,.78)+.22*(1.-exp(-over/.22));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+91.)-.5)*.010,1.);
}`;

/* ── shapes ── */
/** A flower head of radius 1 lying flat: petals, a domed middle, and at close range a green cup beneath. */
function flower(petals: number, long: number, wide: number, dome: number, random: () => number) {
  const at: number[] = [], spot: number[] = [], index: number[] = [];
  for (let k = 0; k < petals; k++) {
    const turn = ((k + (long > 3 ? (random() - 0.5) * 0.36 : 0)) / petals) * 2 * Math.PI, c = Math.cos(turn), s = Math.sin(turn);
    const reach = long > 3 ? 0.9 + random() * 0.12 : 1, lift = (k % 2) * 0.035, twist = long > 3 ? (random() - 0.5) * 0.3 : 0, first = at.length / 3;
    for (let i = 0; i <= long; i++) for (let j = 0; j <= wide; j++) {
      const t = i / long, a = (j / wide) * 2 - 1;
      const w = (3.3 / petals) * Math.pow(0.1 + 0.9 * t, 0.62) * Math.sqrt(Math.max(0.04, 1 - Math.pow(t, 5)));
      // The tip is rounded, with a slight notch.
      const x = (0.15 + 0.85 * t - 0.03 * t * t * t * (1 - a * a)) * reach, z = a * w;
      const y = lift - 0.05 * a * a * (1 - 0.4 * t) + 0.07 * Math.sin(t * 2.6) + twist * z * t;
      at.push(x * c - z * s, y, x * s + z * c);
      spot.push(0, t, a);
      if (i < long && j < wide) { const v = first + i * (wide + 1) + j; index.push(v, v + 1, v + wide + 1, v + 1, v + wide + 2, v + wide + 1); }
    }
  }
  const rings = Math.max(1, dome >> 1);
  const cap = (part: number, radius: number, rise: number, base: number) => {
    const first = at.length / 3;
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= dome; j++) {
      const b = (i / rings) * Math.PI * 0.5, a = (j / dome) * Math.PI * 2;
      at.push(Math.sin(b) * Math.cos(a) * radius, base + Math.cos(b) * rise, Math.sin(b) * Math.sin(a) * radius);
      spot.push(part, 0, 0);
      if (i < rings && j < dome) { const v = first + i * (dome + 1) + j; index.push(v, v + 1, v + dome + 1, v + 1, v + dome + 2, v + dome + 1); }
    }
  };
  cap(1, 0.285, 0.15, 0.03);
  if (long > 3) cap(2, 0.2, -0.17, 0.02);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("aSpot", new THREE.Float32BufferAttribute(spot, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function blade(steps: number) {
  const at: number[] = [], index: number[] = [];
  for (let i = 0; i < steps; i++) at.push(-0.5, i / steps, 0, 0.5, i / steps, 0);
  at.push(0, 1, 0);
  for (let i = 0; i < steps - 1; i++) { const v = i * 2; index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  index.push(steps * 2 - 2, steps * 2 - 1, steps * 2);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

const WHITE = [1, 0.995, 0.97], PINK = [0.94, 0.5, 0.79], ROSE = [0.93, 0.36, 0.64], LILAC = [0.8, 0.7, 0.95], PEACH = [1, 0.74, 0.5];
/** Flowers set by hand: x and y in the 1672×941 frame, width there, distance, tint, and the way each faces. */
const PLACED: [number, number, number, number, number[], [number, number, number]][] = [
  [1448, 790, 500, 1.5, WHITE, [-0.2, 0.62, 0.75]], [1440, 622, 370, 1.75, WHITE, [0.12, 0.95, 0.36]],
  [540, 915, 350, 0.98, WHITE, [0.02, 0.78, 0.62]], [150, 795, 345, 1.02, WHITE, [0.1, 0.86, 0.5]], [78, 722, 300, 1.12, WHITE, [0.2, 0.86, 0.5]],
  [412, 762, 270, 1.7, WHITE, [-0.12, 0.98, 0.1]], [692, 810, 225, 2.05, WHITE, [0.02, 0.84, 0.54]], [1050, 848, 340, 1.2, WHITE, [0.1, 0.99, -0.1]],
  [578, 765, 108, 3, WHITE, [0, 0.9, 0.44]], [512, 668, 92, 3.5, WHITE, [0.1, 0.94, 0.34]], [258, 590, 128, 3.1, WHITE, [0.3, 0.85, 0.42]], [972, 714, 74, 3.8, WHITE, [0, 0.9, 0.42]],
  [264, 446, 62, 5, WHITE, [0.2, 0.86, 0.45]], [1300, 490, 50, 5.5, WHITE, [-0.2, 0.9, 0.4]], [1650, 580, 74, 3.6, WHITE, [0, 1, 0.1]],
  [76, 524, 96, 3.6, PINK, [0.28, 0.8, 0.52]], [658, 676, 88, 3.6, PINK, [-0.2, 0.92, 0.35]], [1100, 616, 94, 3.5, PINK, [-0.14, 0.96, 0.22]],
  [1524, 436, 68, 4.4, PINK, [-0.2, 0.93, 0.3]], [1482, 456, 52, 5, ROSE, [0.1, 0.95, 0.25]], [1630, 393, 60, 4.6, PINK, [-0.1, 0.97, 0.2]],
  [355, 500, 58, 5.2, PINK, [0.1, 0.92, 0.36]], [337, 562, 58, 4.6, ROSE, [0, 0.95, 0.3]], [120, 360, 40, 6, PINK, [0.2, 0.9, 0.35]], [172, 400, 28, 7, ROSE, [0.1, 0.95, 0.25]],
  [1190, 505, 48, 6, PINK, [0, 0.93, 0.36]], [1022, 620, 40, 5.4, ROSE, [0, 0.95, 0.3]],
];

function start(host: HTMLDivElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  } catch {
    return; // No WebGL: the soft ground colour stays.
  }
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.appendChild(canvas);
  renderer.autoClear = false;

  const light = host.clientWidth < 640;
  const time = { value: 0 }, hand = { value: new THREE.Vector4(0, 0, 0, 16 / 9) };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 80);
  const trash: { dispose(): void }[] = [];
  // The same meadow every time.
  let seed = 20261;
  const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const patch = (x: number, z: number) => 0.5 + 0.25 * Math.sin(x * 0.9 + z * 0.5) + 0.25 * Math.sin(x * 0.37 - z * 0.83 + 2) * Math.sin(z * 1.3 + x * 0.2);
  const onMound = (x: number, z: number, k = 1) => (x - MOUND.x) ** 2 + (z - MOUND.z) ** 2 < (MOUND.r * k) ** 2;

  function add(geometry: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, side: THREE.Side = THREE.DoubleSide) {
    const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, side, uniforms: { uTime: time, uHand: hand } });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    trash.push(geometry, material);
    return mesh;
  }
  const instanced = (g: THREE.InstancedBufferGeometry, name: string, data: number[] | Float32Array, size: number) =>
    g.setAttribute(name, new THREE.InstancedBufferAttribute(data instanceof Float32Array ? data : new Float32Array(data), size));

  /* ── ground ── */
  {
    const nx = 120, nz = 150, at: number[] = [], sun: number[] = [], index: number[] = [];
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
      const d = 1.2 * Math.pow(44 / 1.2, i / nz), x = ((j / nx) * 2 - 1) * (d * 0.68 + 0.8);
      at.push(x, height(x, -d) - 0.01, -d);
      sun.push(sunAt(x, -d));
      if (i < nz && j < nx) { const v = i * (nx + 1) + j; index.push(v, v + 1, v + nx + 1, v + 1, v + nx + 2, v + nx + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute("aSun", new THREE.Float32BufferAttribute(sun, 1));
    g.setIndex(index);
    add(g, LAND_VERT, LAND_FRAG);
  }

  /* ── grass: evenly spread over the picture, so thickest near the eye ── */
  function lawn(count: number, near: number, far: number, steps: number) {
    const root = new Float32Array(count * 3), form = new Float32Array(count * 4), look = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const d = near * Math.pow(far / near, random()), x = (random() * 2 - 1) * (d * TAN * 1.9 + 0.35), z = -d;
      const mound = onMound(x, z), tuft = patch(x * 2.3, z * 2.3), close = 1 - smooth(2, 6.5, d);
      const tall = (mound ? 0.115 : 0.17 + 0.15 * tuft + 0.24 * close * random()) * (0.65 + 0.7 * random()) + d * 0.0035;
      root.set([x, height(x, z) - 0.02, z], i * 3);
      form.set([tall, 0.008 + d * 0.0015 + close * 0.010 * random(), (random() - 0.5) * 2, 0.12 + 0.38 * random() * (mound ? 0.7 : 1)], i * 4);
      look.set([sunAt(x, z), Math.min(1, Math.max(0, -0.05 + 0.45 * tuft + 0.75 * random() * random() + (mound ? 0.15 : 0))), random()], i * 3);
    }
    const g = blade(steps);
    instanced(g, "aRoot", root, 3);
    instanced(g, "aForm", form, 4);
    instanced(g, "aLook", look, 3);
    g.instanceCount = count;
    add(g, BLADE_VERT, BLADE_FRAG);
  }
  lawn(light ? 22000 : 52000, 1.7, 8, 5);
  lawn(light ? 45000 : 120000, 7, 36, 2);

  /* ── flowers ── */
  type Bed = { root: number[]; face: number[]; tint: number[]; own: number[] };
  const bed = (): Bed => ({ root: [], face: [], tint: [], own: [] });
  function plant(b: Bed, x: number, z: number, tall: number, radius: number, tint: number[], face: [number, number, number]) {
    const n = Math.hypot(...face), y = height(x, z), v = 0.95 + 0.07 * random();
    b.root.push(x, y, z);
    b.face.push(face[0] / n, face[1] / n, face[2] / n, radius);
    b.tint.push(tint[0] * v, tint[1] * v, tint[2] * v, 1);
    b.own.push(tall, sunAt(x, z), random());
  }
  const closeUp = bed(), middle = bed(), distant = bed();
  for (const [px, py, width, d, tint, face] of PLACED) {
    const x = ((px - 836) / 470) * TAN * d, y = EYE + ((470 - py) / 470) * TAN * d;
    plant(d < 2.5 ? closeUp : middle, x, -d, Math.max(0.12, y - height(x, -d)), (width / 941) * TAN * d, tint, face);
  }
  const lean = (k: number): [number, number, number] => [(random() - 0.5) * k + 0.12, 0.9, 0.18 + (random() - 0.35) * k];
  const colour = () => { const r = random(); return r < 0.74 ? WHITE : r < 0.87 ? PINK : r < 0.93 ? ROSE : r < 0.98 ? LILAC : PEACH; };
  /** Scatter flowers in drifts, never on the mound. */
  function scatter(b: Bed, count: number, near: number, far: number, sparse: number) {
    for (let i = 0, tries = 0; i < count && tries < count * 40; tries++) {
      const d = near * Math.pow(far / near, random()), x = (random() * 2 - 1) * (d * TAN * 1.88 + 0.2), z = -d;
      const ridge = smooth(23, 28, d) * 0.5, valley = smooth(15, 19, d) * smooth(9, 2, Math.abs(x - 1)) * 0.6;
      if (onMound(x, z, 1.12) || Math.pow(patch(x, z), 2.2) + ridge + valley < random() * sparse) continue;
      // Keep the grass in front of the mound open.
      if (d < 11 && Math.abs(x) < d * 0.24 && random() < 0.9) continue;
      const tint = colour(), r = (tint === WHITE ? 0.105 : 0.085) * (0.75 + 0.5 * random()) + d * 0.0012;
      if (tint === LILAC) {
        // Lilac ones grow in clusters.
        const tall = 0.3 + 0.2 * random();
        for (let k = 0; k < 8; k++) plant(b, x + (random() - 0.5) * 0.2, z + (random() - 0.5) * 0.16, tall + (random() - 0.5) * 0.13, r * 0.42, LILAC, lean(1.3));
      } else plant(b, x, z, 0.24 + 0.24 * random() + d * 0.003, r, tint, lean(0.8));
      i++;
    }
  }
  scatter(middle, light ? 85 : 140, 4.4, 11, 1.25);
  scatter(distant, light ? 1300 : 2900, 10, 35, 1.25);

  function bloom(b: Bed, shape: THREE.InstancedBufferGeometry, stems: boolean) {
    const stalk = new THREE.InstancedBufferGeometry();
    if (stems) {
      const tube = new THREE.CylinderGeometry(1, 1, 1, 6, 7, true).translate(0, 0.5, 0);
      stalk.setAttribute("position", tube.getAttribute("position"));
      stalk.setIndex(tube.getIndex());
      tube.dispose();
    }
    for (const g of stems ? [shape, stalk] : [shape]) {
      instanced(g, "aRoot", b.root, 3);
      instanced(g, "aFace", b.face, 4);
      instanced(g, "aTint", b.tint, 4);
      instanced(g, "aOwn", b.own, 3);
      g.instanceCount = b.root.length / 3;
    }
    add(shape, FLOWER_VERT, FLOWER_FRAG);
    if (stems) add(stalk, STEM_VERT, STEM_FRAG);
  }
  bloom(closeUp, flower(11, 14, 8, 28, random), true);
  bloom(middle, flower(10, 5, 4, 12, random), true);
  bloom(distant, flower(8, 2, 2, 6, random), false);

  /* ── dew and pollen ── */
  const pixels = { value: 1080 };
  {
    const at: number[] = [], own: number[] = [], count = light ? 260 : 620;
    for (let i = 0; i < count; i++) {
      const air = i % 7 === 0, d = air ? 1.6 + 9 * random() : 1.9 * Math.pow(5, random()), x = (random() * 2 - 1) * d * TAN * 1.85;
      at.push(x, height(x, -d) + (air ? 0.4 + 1.1 * random() : 0.12 + 0.2 * random()), -d);
      own.push(random(), air ? 1 : 0);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute("aOwn", new THREE.Float32BufferAttribute(own, 2));
    // Adds light but leaves the stored blur alone.
    const m = new THREE.ShaderMaterial({
      vertexShader: GLINT_VERT, fragmentShader: GLINT_FRAG, uniforms: { uTime: time, uHand: hand, uPixels: pixels }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    const points = new THREE.Points(g, m);
    points.frustumCulled = false;
    points.renderOrder = 2;
    scene.add(points);
    trash.push(g, m);
  }

  /* ── sky and lens ── */
  const tri = new THREE.BufferGeometry();
  tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const clouds = new THREE.WebGLRenderTarget(light ? 700 : 1280, light ? 196 : 358, { type: THREE.HalfFloatType, depthBuffer: false });
  const target = new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: 4 });
  const span = { value: new THREE.Vector2(16 / 9, 1) }, size = { value: new THREE.Vector2(16, 9) };
  const full = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, defines = {}) => {
    const m = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(tri, m), s = new THREE.Scene();
    mesh.frustumCulled = false;
    s.add(mesh);
    trash.push(m);
    return s;
  };
  const cloudPass = full(CLOUD_FRAG, { uTime: time, uHand: hand, uPuffs: { value: PUFFS.map((p) => new THREE.Vector4(...p)) } });
  const skyPass = full(SKY_FRAG, { uTime: time, uHand: hand, uCloud: { value: clouds.texture }, uSpan: span });
  const lensPass = full(LENS_FRAG, { uScene: { value: target.texture }, uSize: size }, { TAPS: light ? 32 : 56 });
  trash.push(tri, clouds, target);

  let panX = 0, panY = 0;
  function draw() {
    const w = (2 * Math.PI * time.value) / LOOP;
    camera.position.set(panX + 0.02 * Math.sin(w), EYE + panY + 0.008 * Math.sin(w * 2), 0);
    camera.lookAt(panX * 0.4, EYE, -13);
    renderer.setRenderTarget(clouds);
    renderer.render(cloudPass, camera);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(skyPass, camera);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(lensPass, camera);
  }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight), aspect = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2, 2000 / w));
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(size.value);
    target.setSize(size.value.x, size.value.y);
    // Boxes wider than 16:9 crop the top and bottom, so the meadow always reaches both sides.
    const k = Math.min(1, 16 / 9 / aspect);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(TAN * k));
    camera.updateProjectionMatrix();
    span.value.set(k * aspect, k);
    hand.value.w = aspect;
    pixels.value = size.value.y / k;
    draw();
  }

  const events = new AbortController(), aim = { x: 0, y: 0, on: 0 };
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    aim.on = Math.abs(x) <= 1 && Math.abs(y) <= 1 ? 1 : 0;
    if (aim.on) { aim.x = x; aim.y = y; }
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, seen = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-5 * dt), h = hand.value;
    last = now;
    time.value = (time.value + dt) % LOOP;
    h.x += (aim.x - h.x) * ease;
    h.y += (aim.y - h.y) * ease;
    h.z += (aim.on - h.z) * ease * 0.5;
    panX += (aim.x * aim.on * 0.09 - panX) * ease * 0.25;
    panY += (aim.y * aim.on * 0.03 - panY) * ease * 0.25;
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
 * Daisy Hollow — a grassy mound in a valley of wildflowers, with evening cloud
 * behind it and daisies close enough to touch. Built with Three.js: every
 * blade and petal is geometry, bent by the wind in the vertex shader, and a
 * second pass softens whatever is too near the lens.
 *
 * Fills any positioned box. Grass and flowers part around the cursor.
 */
export default function DaisyHollow({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => start(ref.current!), []);
  return <div ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#7fa65a" }} />;
}
