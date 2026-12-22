"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Everything repeats after this many seconds, so a recording loops without a seam. */
const LOOP = 12;

/**
 * One petal: a wide membrane that runs through `path` and turns over as it
 * goes. `width` is its half-width and `twist` its angle at each point of the
 * path, `turn` how far it rolls back and forth, and `phase` when.
 */
type Petal = { path: [number, number, number][]; width: number[]; twist: number[]; turn: number; phase: number; dots: number; seed: number };

/* Units: the frame is about 16 × 9 at z = 0, where the lens is focused. Larger z is nearer. */
const PETALS: Petal[] = [
  // The sharp pair in the middle.
  { path: [[-2.2, -5.6, 0.3], [-0.7, -2.4, 0.2], [0.1, 0.4, 0], [1.9, 2.9, -0.2], [4.6, 4.9, -0.6]], width: [1.5, 1.15, 1.25, 1.5, 0.7], twist: [0.5, 1.25, 2.1, 2.95, 3.7], turn: 0.42, phase: 0, dots: 1, seed: 1 },
  { path: [[0.1, -5.8, 0.9], [1.7, -3, 0.7], [3.5, -0.5, 0.5], [5.1, 2.2, 0.2], [6.3, 5.6, -0.2]], width: [0.5, 1.2, 1.75, 1.5, 0.8], twist: [-0.7, -0.25, 0.3, 0.95, 1.8], turn: 0.38, phase: 0.22, dots: 1.05, seed: 2 },
  { path: [[-7.6, -4.7, -0.5], [-4.6, -2.7, -0.4], [-2.2, -1, -0.5], [-0.8, 1.6, -0.9], [-1.1, 5.4, -1.4]], width: [0.7, 1.5, 1.35, 1, 0.8], twist: [0.2, 0.55, 1.2, 1.9, 2.7], turn: 0.4, phase: 0.55, dots: 0.95, seed: 3 },
  // Close to the lens, out of focus.
  { path: [[-10, 5.4, 2.4], [-7.4, 3.5, 2.2], [-4.9, 1.9, 1.9], [-4.6, -0.6, 1.5], [-6.4, -3.4, 1.4]], width: [1.6, 1.8, 1.2, 0.9, 0.5], twist: [0.1, 0.5, 1.3, 2, 2.5], turn: 0.34, phase: 0.7, dots: 0.8, seed: 4 },
  { path: [[4.4, -6, 2.4], [6.2, -3.6, 2.2], [7.6, -1, 1.9], [8.1, 2, 1.7], [9.6, 5.2, 1.6]], width: [1.2, 1.6, 1.2, 0.8, 0.8], twist: [0.4, 0.9, 1.5, 2.3, 2.9], turn: 0.34, phase: 0.4, dots: 0.8, seed: 5 },
  // Falling away behind.
  { path: [[-9, -1.5, -3.2], [-5.4, -0.2, -3], [-2.4, 1.6, -3.2], [1, 2.6, -3.6], [5, 1.8, -4]], width: [1.4, 1.7, 1.4, 1.8, 1.2], twist: [0.4, 1, 1.7, 2.3, 3.1], turn: 0.32, phase: 0.1, dots: 0.8, seed: 6 },
  { path: [[-3.4, -6, -2.6], [0.6, -3.7, -2.4], [4.2, -2.9, -2.5], [7.4, -3.4, -2.8], [11, -2, -3]], width: [1.4, 1.5, 1.7, 1.3, 1.2], twist: [0.3, 0.8, 1.35, 2, 2.6], turn: 0.32, phase: 0.85, dots: 0.85, seed: 7 },
  { path: [[-11, -6.4, -3.6], [-7, -4.4, -3.6], [-3.6, -3.8, -3.9], [-0.4, -1.5, -4.4], [1.6, 2, -5]], width: [1.4, 1.6, 1.6, 1.4, 1.2], twist: [0.9, 1.4, 2, 2.7, 3.3], turn: 0.3, phase: 0.35, dots: 0.8, seed: 8 },
  { path: [[2, 7, -5], [4.6, 4.4, -5.2], [8, 2.2, -5.4], [11, -0.8, -5.6], [13, -4, -6]], width: [1.6, 2, 1.7, 1.8, 1.4], twist: [0.2, 0.7, 1.4, 2, 2.8], turn: 0.28, phase: 0.6, dots: 0.8, seed: 9 },
  { path: [[-13, 3, -6], [-8.6, 4.4, -6], [-4, 5.2, -6.4], [0.6, 4.2, -6.8], [4, 6, -7]], width: [1.8, 2.1, 1.7, 1.8, 1.5], twist: [0.6, 1.1, 1.8, 2.4, 3], turn: 0.28, phase: 0.95, dots: 0.8, seed: 10 },
  { path: [[-6, -8, -6.6], [-1.6, -4.8, -6.8], [3.4, -1.4, -7], [8.4, 0.6, -7.2], [13, 3.6, -7.4]], width: [1.8, 2.2, 1.8, 2, 1.6], twist: [0.2, 0.9, 1.5, 2.2, 2.9], turn: 0.26, phase: 0.15, dots: 0.8, seed: 11 },
];

const LENS_Z = 15;
/** Vertical half-field at z = 0, as a slope. */
const TAN = 4.5 / LENS_Z;
const ALONG = 220;
const ACROSS = 44;

/* The spine and the turn are splined in the shader, so the normals follow the motion exactly. */
const PETAL_VERT = /* glsl */ `
uniform float uTime;
uniform vec3 uPath[5];
uniform float uWidth[5];
uniform float uTwist[5];
uniform float uReach[5];  // distance travelled along the path at each point
uniform float uTurn, uPhase, uSeed;
uniform vec3 uHand;    // pointer on the focal plane, and how strongly it is felt
varying vec3 vPos, vNorm;
varying vec2 vSheet;   // position on the petal, in world units, for the specks
varying float vEdge, vAlong;
const float W=${((2 * Math.PI) / LOOP).toFixed(8)};
vec4 weights(float f){ float g=f*f,h=g*f; return .5*vec4(-h+2.*g-f,3.*h-5.*g+2.,-3.*h+4.*g+f,h-g); }
int pick(int i){ return clamp(i,0,4); }
vec3 surface(float t,float s){
  float u=clamp(t,0.,1.)*4.; int k=int(min(3.,floor(u))); vec4 w=weights(u-float(k));
  int a=pick(k-1),b=k,c=pick(k+1),d=pick(k+2);
  vec3 p=uPath[a]*w.x+uPath[b]*w.y+uPath[c]*w.z+uPath[d]*w.w;
  float wide=max(.05,uWidth[a]*w.x+uWidth[b]*w.y+uWidth[c]*w.z+uWidth[d]*w.w);
  float roll=uTwist[a]*w.x+uTwist[b]*w.y+uTwist[c]*w.z+uTwist[d]*w.w;
  float ph=uPhase*6.2832;
  roll+=uTurn*sin(W*uTime+ph+t*1.7)+uTurn*.35*sin(2.*W*uTime+ph*2.+t*3.1);
  p.x+=.24*sin(W*uTime+ph+t*2.2); p.y+=.20*sin(W*uTime+ph*1.7+t*1.9); p.z+=.22*cos(W*uTime+ph+t*2.6);
  vec2 off=p.xy-uHand.xy;
  float near=exp(-dot(off,off)*.13)*uHand.z*exp(-p.z*p.z*.05);
  roll+=near*.75; p.xy+=off*near*.10;
  vec3 dir=normalize(uPath[4]-uPath[0]);
  vec3 side=normalize(cross(dir,vec3(0.,0.,1.))), up=cross(side,dir);
  // Cupped, with a slow ruffle toward the rim.
  float cup=.42*s*s-.12+.10*s*s*s*sin(t*11.+ph+W*uTime);
  float c1=cos(roll),s1=sin(roll);
  return p+wide*(side*(s*c1-cup*s1)+up*(s*s1+cup*c1));
}
void main(){
  float t=position.x,s=position.y;
  vec3 p=surface(t,s), a=surface(t+.004,s)-surface(t-.004,s), b=surface(t,s+.02)-surface(t,s-.02);
  vPos=p; vNorm=normalize(cross(a,b)+1e-6); vEdge=abs(s); vAlong=t;
  float u=t*4.; int k=int(min(3.,floor(u))); vec4 w=weights(u-float(k));
  vSheet=vec2(uReach[pick(k-1)]*w.x+uReach[k]*w.y+uReach[pick(k+1)]*w.z+uReach[pick(k+2)]*w.w,s*1.4)+uSeed*17.3;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;

const PETAL_FRAG = /* glsl */ `
uniform float uTime, uDots;
varying vec3 vPos, vNorm;
varying vec2 vSheet;
varying float vEdge, vAlong;
const float W=${((2 * Math.PI) / LOOP).toFixed(8)};
vec3 hash3(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash3(i).x,hash3(i+vec2(1,0)).x,f.x),mix(hash3(i+vec2(0,1)).x,hash3(i+vec2(1,1)).x,f.x),f.y); }
// Glowing specks scattered over the skin: one per cell, each with its own size and brightness.
float specks(vec2 p,float cell,float keep,float size,float soft){
  p/=cell; vec2 id=floor(p); float sum=0., px=max(length(dFdx(p)),length(dFdy(p)));
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g=id+vec2(x,y); vec3 h=hash3(g);
    if(h.z>keep) continue;
    float big=pow(hash3(g+41.7).x,5.);
    float r=size*(.62+1.1*big), d=length(p-g-.15-.7*h.xy);
    float blink=.78+.22*sin(W*uTime*(1.+floor(h.x*3.))+h.y*6.283);
    // Never thinner than a pixel: dim it instead, so far specks don't sparkle.
    float rr=max(r,px*(.8+soft*4.5));
    sum+=smoothstep(rr,rr*.3,d)*(.5+1.5*big)*blink*min(1.,pow(r/rr,.75));
  }
  return sum;
}
void main(){
  vec3 eye=normalize(vec3(0.,0.,${LENS_Z.toFixed(1)})-vPos), n=normalize(vNorm);
  n*=sign(dot(n,eye));
  float face=clamp(dot(n,eye),0.,1.);
  float rim=pow(1.-face,2.6);
  float hem=smoothstep(.955,.995,vEdge);
  float key=pow(max(0.,dot(n,normalize(vec3(-.55,.5,.55)))),5.);
  float low=pow(max(0.,dot(n,normalize(vec3(.5,-.75,.5)))),4.);
  float mott=noise(vSheet*1.1)*.6+noise(vSheet*2.7)*.4;
  vec3 teal=vec3(.17,.62,.68), blue=vec3(.08,.24,.62), ice=vec3(.52,.94,1.);
  vec3 col=vec3(.003,.009,.018)+vec3(.006,.03,.055)*mott;
  col+=blue*(key*.44+low*.30)*(.35+.75*mott);
  col+=mix(blue,teal,.62)*rim*1.15;
  col+=teal*smoothstep(.68,1.,vEdge)*.13+mix(teal,ice,.35)*hem*.62;
  float dense=.52+.5*noise(vSheet*.7+4.);
  float d=vPos.z;
  float blur=d>0.?smoothstep(.75,2.9,d)*.85:smoothstep(.7,6.,-d);
  float dots=.8*specks(vSheet,.066,dense,.21,blur)+.9*specks(vSheet+7.7,.15,.42,.17,blur);
  col+=mix(teal,ice,.62)*dots*uDots*(.50+.5*face)*(.62+.7*mott);
  // Light dies away with depth, and toward the upper right.
  col*=mix(1.,.24,smoothstep(-1.,-7.5,vPos.z));
  col*=1.-.42*smoothstep(1.,8.,vPos.x*.55+vPos.y*.75);
  col*=smoothstep(0.,.07,vAlong)*smoothstep(1.,.93,vAlong);
  gl_FragColor=vec4(col,(d>.75?-1.:1.)*blur*.5+.5);         // alpha: under half is nearer than the focus
}`;

const QUAD_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

/* A lens: every pixel gathers the light of neighbours whose own blur disc reaches it. */
const LENS_FRAG = /* glsl */ `
uniform sampler2D uScene; uniform vec2 uSize; uniform float uTime;
varying vec2 vUv;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec4 here=texture2D(uScene,vUv);
  float reach=uSize.y*.024, mine=abs(here.a-.5)*2.;
  float own=.12/(.12+mine*mine);
  vec3 sum=here.rgb*own; float total=own;
  float start=(hash(gl_FragCoord.xy)-.5)*.9;
  for(int i=1;i<TAPS;i++){
    float r=sqrt(float(i)/float(TAPS)), a=float(i)*2.39996+start;
    vec4 s=texture2D(uScene,vUv+vec2(cos(a),sin(a))*r*reach/uSize);
    float its=abs(s.a-.5)*2.;
    // Something blurred behind a sharp petal must not bleed over it; something in front may.
    float disc=s.a<.5?its:min(its,mine+.02);
    float w=smoothstep(r-.12,r+.04,disc)/(.12+disc*disc);
    sum+=s.rgb*w*.12; total+=w*.12;
  }
  vec3 col=sum/total;
  // A little halation from the bright specks and rims.
  vec3 halo=vec3(0.);
  float turn=hash(gl_FragCoord.xy+17.)*6.283;
  for(int i=0;i<24;i++){ float a=float(i)*2.39996+turn; vec3 c=texture2D(uScene,vUv+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/24.)*uSize.y*.02/uSize).rgb; halo+=max(vec3(0.),c-.12); }
  col+=halo*.016;
  vec2 q=vUv-.5; col*=1.-.75*dot(q,q);
  col=1.-exp(-col*1.55);
  col=pow(col,vec3(.80));
  col+=(hash(gl_FragCoord.xy+91.)-.5)*.012;
  gl_FragColor=vec4(col,1.);
}`;

function start(host: HTMLDivElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  } catch {
    return; // No WebGL: the dark ground stays.
  }
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.appendChild(canvas);
  renderer.setClearColor(0x000204, 1);

  const light = host.clientWidth < 640;
  const time = { value: 0 }, hand = { value: new THREE.Vector3() };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33.4, 16 / 9, 0.5, 60);
  const trash: { dispose(): void }[] = [];

  // x runs along the petal, y across it.
  const sheet = new THREE.PlaneGeometry(1, 2, light ? ALONG / 2 : ALONG, light ? ACROSS / 2 : ACROSS);
  sheet.translate(0.5, 0, 0);
  trash.push(sheet);
  for (const p of PETALS) {
    // Carry both ends on out of the frame.
    const path = p.path.map((v) => new THREE.Vector3(...v));
    path[0].addScaledVector(path[0].clone().sub(path[1]), 0.7);
    path[4].addScaledVector(path[4].clone().sub(path[3]), 0.7);
    const reach = [0];
    for (let i = 1; i < 5; i++) reach.push(reach[i - 1] + path[i].distanceTo(path[i - 1]));
    const material = new THREE.ShaderMaterial({
      vertexShader: PETAL_VERT,
      fragmentShader: PETAL_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: time, uHand: hand,
        uPath: { value: path }, uReach: { value: reach },
        uWidth: { value: p.width }, uTwist: { value: p.twist }, uTurn: { value: p.turn }, uPhase: { value: p.phase }, uSeed: { value: p.seed }, uDots: { value: p.dots },
      },
    });
    const mesh = new THREE.Mesh(sheet, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    trash.push(material);
  }

  const target = new THREE.WebGLRenderTarget(16, 9, { type: THREE.HalfFloatType, samples: 4 });
  const tri = new THREE.BufferGeometry();
  tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const lens = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: LENS_FRAG, depthTest: false, depthWrite: false,
    defines: { TAPS: light ? 36 : 64 },
    uniforms: { uScene: { value: target.texture }, uSize: { value: new THREE.Vector2(16, 9) }, uTime: time },
  });
  const post = new THREE.Scene();
  const quad = new THREE.Mesh(tri, lens);
  quad.frustumCulled = false;
  post.add(quad);
  trash.push(target, tri, lens);

  let panX = 0, panY = 0;
  function draw() {
    camera.position.set(panX, panY, LENS_Z);
    camera.lookAt(0, 0, 0);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(post, camera);
  }
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, light ? 1.5 : 2, 2200 / w));
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(lens.uniforms.uSize.value);
    target.setSize(lens.uniforms.uSize.value.x, lens.uniforms.uSize.value.y);
    camera.aspect = w / h;
    // Boxes wider than 16:9 crop the top and bottom rather than run past the petals.
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(TAN * Math.min(1, 16 / 9 / camera.aspect)));
    camera.updateProjectionMatrix();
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
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-2.5 * dt);
    last = now;
    time.value = (time.value + dt) % LOOP;
    const halfH = LENS_Z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), h = hand.value;
    h.x += (aim.x * halfH * camera.aspect - h.x) * ease;
    h.y += (aim.y * halfH - h.y) * ease;
    h.z += (aim.on - h.z) * ease * 0.7;
    panX += (aim.x * aim.on * 0.7 - panX) * ease * 0.5;
    panY += (aim.y * aim.on * 0.4 - panY) * ease * 0.5;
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
 * Glow Petals — dark membranes turning over in deep water, their rims lit teal
 * and their skin scattered with glowing specks, seen through a shallow lens.
 * Built with Three.js: the petals twist in the vertex shader, and a second
 * pass blurs whatever is off the focal plane.
 *
 * Fills any positioned box. The petals nearest the cursor roll away from it.
 */
export default function GlowPetals({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => start(ref.current!), []);
  return <div ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#000204" }} />;
}
