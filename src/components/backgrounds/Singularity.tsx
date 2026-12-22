"use client";

import { useEffect, useRef } from "react";

/** The scene repeats after this many seconds, so a recording loops without a seam. */
const LOOP = 12;

const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* Drawn once: the streaks in the gas, unrolled. Across is the angle, up is the distance from the hole. */
const GAS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 color;
float hash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  float a=vUv.x*6.2831853; vec2 c=vec2(cos(a),sin(a)); float r=vUv.y;
  // Orbiting gas is drawn out along its path, so the noise is long that way and thin across it.
  float wave=noise(vec3(c*1.2,r*9.))-.5; r+=wave*.030;
  float broad=noise(vec3(c*.7+4.,r*13.)), mid=noise(vec3(c*1.5+9.,r*46.)), fine=noise(vec3(c*2.6+2.,r*150.)), hair=noise(vec3(c*4.5+7.,r*420.));
  float lump=noise(vec3(c*2.2+20.,r*7.))*.6+noise(vec3(c*6.+11.,r*24.))*.4;
  color=vec4(broad,mid*.55+fine*.30+hair*.15,lump,1.);
}`;

/* Units: the hole's radius is 1. Every pixel sends a ray backwards from the eye and lets gravity bend it. */
const TRACE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 color;
uniform float uTime; uniform vec2 uSpan; uniform vec2 uTilt; uniform sampler2D uGas;
const float TAU=6.2831853, IN=2.05, OUT=13.2, FAR=30.;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }

float gas(float r,float a,float lod){
  vec4 g=textureLod(uGas,vec2(a/TAU,(r-IN)/(OUT-IN)),lod);
  float streak=smoothstep(.26,.74,g.y), band=smoothstep(.22,.72,g.x);
  return (.05+1.35*streak*streak)*(.07+1.25*band)*(.45+1.0*g.z);
}
// Red, green and blue ride slightly different orbits, which is where the colour comes from.
vec3 streaks(float r,float a,float lod){
  float split=.050+.034*(r-IN);
  return vec3(gas(r+split,a,lod),gas(r,a,lod),gas(r-split,a,lod));
}
/** Light from one passage through the disk, and how much it hides what lies behind. */
vec4 disk(vec3 p,vec3 dir,int pass){
  float lod=float(pass)*1.6;
  float r=length(p.xz);
  if(r<IN||r>OUT) return vec4(0.);
  float a=atan(p.z,p.x);
  // Gas nearer the hole goes round faster, as it must. Two copies take turns, so the shear never winds up and the loop closes.
  float spin=2.1*pow(IN/r,1.5), u=fract(uTime/${LOOP / 2}.), v=fract(u+.5), k=.5-.5*cos(TAU*u);
  vec3 e=streaks(r,a-spin*(u-.5)*${LOOP / 2}.,lod)*k+streaks(r,a+2.4-spin*(v-.5)*${LOOP / 2}.,lod)*(1.-k);
  e.g=mix(e.g,(e.r+e.b)*.5,.38);                          // less green in the fringes
  // Knots of hotter gas, each making a whole number of turns.
  for(int i=0;i<3;i++){
    float n=float(i), at=3.1+n*1.5, turns=4.-n;
    float d=mod(a-TAU*(turns*uTime/${LOOP}.+n*.37)+TAU*.5,TAU)-TAU*.5;
    e*=1.+1.7*exp(-pow((r-at)/.34,2.))*exp(-d*d*(d<0.?1.3:14.));
  }
  float x=(r-IN)/(OUT-IN);
  float heat=pow(IN/r,1.7)*smoothstep(0.,.018,x)*smoothstep(1.,.62,x)*(1.+2.6*exp(-(r-IN)*.75));
  e=mix(e,vec3(dot(e,vec3(.34)))+.22,.62*exp(-(r-IN)*.65));       // hottest gas nearest the hole: denser, and white
  // Relativity: gas coming toward the eye looks brighter and bluer, and light loses energy climbing out.
  float speed=sqrt(.5/(r-1.)); vec3 way=normalize(vec3(-p.z,0.,p.x));
  float g=sqrt(1.-speed*speed)*sqrt(1.-1./r)/(1.-speed*dot(way,-dir));
  float boost=pow(g,2.9);
  vec3 tint=mix(vec3(1.25,.66,.30),vec3(.86,.98,1.18),smoothstep(.45,1.15,g+.10*(1.-x)));
  tint=mix(tint,vec3(1.75,.86,.20),.85*smoothstep(.30,.55,x)*smoothstep(.85,.6,x)*smoothstep(1.,.6,g));
  // Light that has gone right round the hole shows only as a thin ring.
  if(pass>0) heat*=pass>1?0.:smoothstep(2.75,2.15,r)*1.2;
  float veil=smoothstep(1.,.35,x)*smoothstep(0.,.02,x);
  return vec4(e*tint*heat*boost*12.5,clamp(veil*(.62+.75*e.g),0.,.96));
}
void main(){
  vec2 q=(vUv*2.-1.)*uSpan;
  // The whole picture leans over, and sways a little.
  float roll=-.60+.018*sin(TAU*uTime/${LOOP}.)+uTilt.x, c=cos(roll), s=sin(roll);
  q=mat2(c,-s,s,c)*q;
  float high=.150+.020*sin(TAU*uTime/${LOOP}.+1.2)+uTilt.y;
  vec3 eye=vec3(0.,sin(high),cos(high))*FAR, fwd=normalize(-eye), side=vec3(1.,0.,0.), top=cross(side,fwd);
  vec3 p=eye, dir=normalize(fwd*FAR+side*q.x+top*q.y);
  // Skip the empty stretch before the disk.
  float b=dot(p,dir), miss=dot(p,p)-b*b, reach=15.;
  vec3 light=vec3(0.); float left=1.;
  if(miss<reach*reach){
    p+=dir*(-b-sqrt(reach*reach-miss));
    vec3 h=cross(p,dir); float h2=dot(h,h); // Low rays set out already under the disk, so they have used up their first crossing.
    int hits=p.y<0.?1:0;
    for(int i=0;i<STEPS;i++){
      float r=length(p), d=clamp((r-.9)*.13,.022,.9);
      // Never step far past the plane of the disk.
      vec3 was=p, bend=-1.5*h2*p/(r*r*r*r*r);
      dir+=bend*d*.5; p+=dir*d;
      float r2=length(p); dir+=-1.5*h2*p/(r2*r2*r2*r2*r2)*d*.5;
      if(was.y*p.y<0.){
        vec3 at=mix(was,p,was.y/(was.y-p.y));
        vec4 lit=disk(at,normalize(dir),hits);
        light+=lit.rgb*left*(hits>0?smoothstep(.3,-1.1,q.y):1.); left*=1.-lit.a; hits++;
      }
      if(r2<1.02||left<.02) break;
      if(r2>reach+.5&&dot(p,dir)>0.) break;
    }
  }
  color=vec4(min(light,vec3(24.)),1.);
}`;

const FINISH = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 color; uniform sampler2D uLight; uniform vec2 uSpan;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 look(vec2 uv,float soft){
  if(soft<.02) return textureLod(uLight,uv,0.).rgb;
  vec3 sum=vec3(0.);
  for(int i=0;i<10;i++){ float a=float(i)*2.39996, r=sqrt((float(i)+.5)/10.); sum+=textureLod(uLight,uv+vec2(cos(a),sin(a))*r*soft*.16/uSpan,soft*2.4).rgb; }
  return sum*.1;
}
void main(){
  vec2 q=(vUv*2.-1.)*uSpan;
  // The ends of the disk lie outside the focus.
  float away=length(q), soft=smoothstep(4.6,11.,away);
  // A plain lens: red and blue land a little apart, more so off centre.
  vec2 slip=(normalize(vec2(.86,.42))*.030+q*.0035)/uSpan*.5;
  vec3 c=vec3(look(vUv+slip,soft).r,look(vUv,soft).g,look(vUv-slip,soft).b);
  vec3 glow=vec3(0.);
  for(int i=0;i<4;i++){ float l=3.+float(i)*1.1; vec2 o=vec2(.5)*exp2(l)/vec2(textureSize(uLight,0));
    glow+=(textureLod(uLight,vUv+o,l).rgb+textureLod(uLight,vUv-o,l).rgb+textureLod(uLight,vUv+vec2(o.x,-o.y),l).rgb+textureLod(uLight,vUv+vec2(-o.x,o.y),l).rgb)*.25; }
  c+=glow*vec3(.017,.019,.026);
  c=1.-exp(-c*.92);
  c=pow(c,vec3(.80));
  c+=(hash(gl_FragCoord.xy)-.5)*.010*smoothstep(0.,.02,c.g+c.b);
  color=vec4(c,1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })!;
  // Without half-float targets the black ground stays.
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;
  const light = canvas.clientWidth < 640;

  function program(fragment: string) {
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || "Shader failed");
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || "Link failed");
    return p;
  }
  function target(w: number, h: number, inner: number, type: number, wrap: number): Target {
    const tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, gl.RGBA, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  const drop = (t?: Target) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } };
  const gasP = program(GAS), traceP = program(TRACE.replace("STEPS", light ? "150" : "210")), endP = program(FINISH);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  function pass(p: WebGLProgram, to: Target | null, from?: Target) {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    if (from) gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.uniform2f(gl.getUniformLocation(p, "uSpan"), spanX, spanY);
    if (p === traceP) {
      gl.uniform1f(gl.getUniformLocation(p, "uTime"), time);
      gl.uniform2f(gl.getUniformLocation(p, "uTilt"), tiltX, tiltY);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (to) { gl.bindTexture(gl.TEXTURE_2D, to.tex); gl.generateMipmap(gl.TEXTURE_2D); }
  }

  let time = 0, spanX = 1, spanY = 1, tiltX = 0, tiltY = 0;
  let picture: Target | undefined;
  const streaks = target(2048, 1024, gl.RGBA8, gl.UNSIGNED_BYTE, gl.REPEAT);
  pass(gasP, streaks);

  function draw() {
    if (!picture) return;
    pass(traceP, picture, streaks);
    pass(endP, null, picture);
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), shape = w / h;
    const ratio = Math.min(devicePixelRatio, 2, 2400 / w);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    // Wide enough to hold the hole and its bright inner disk, whatever the shape of the box.
    spanY = Math.max(7.6, 5.4 / shape);
    spanX = spanY * shape;
    // Tracing is the costly part, so it stops at 1600px and is scaled up.
    const k = Math.min(1, (light ? 760 : 1600) / canvas.width);
    drop(picture);
    picture = target(Math.max(1, Math.round(canvas.width * k)), Math.max(1, Math.round(canvas.height * k)), gl.RGBA16F, gl.HALF_FLOAT, gl.CLAMP_TO_EDGE);
    draw();
  }

  const events = new AbortController(), aim = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    aim.x = inside ? x * 0.07 : 0;
    aim.y = inside ? y * 0.09 : 0;
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, shown = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-1.8 * dt);
    last = now;
    time = (time + dt) % LOOP;
    tiltX += (aim.x - tiltX) * ease;
    tiltY += (aim.y - tiltY) * ease;
    draw();
    raf = requestAnimationFrame(tick);
  }
  /** Runs only while it can be seen and motion is welcome. */
  function sync() {
    cancelAnimationFrame(raf);
    last = 0;
    if (shown && !document.hidden && !motion.matches) raf = requestAnimationFrame(tick);
  }
  const watch = new IntersectionObserver(([e]) => { shown = e.isIntersecting; sync(); });
  watch.observe(canvas);
  document.addEventListener("visibilitychange", sync, { signal: events.signal });
  motion.addEventListener("change", sync, { signal: events.signal });
  const box = new ResizeObserver(resize);
  box.observe(canvas);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    box.disconnect();
    events.abort();
    [streaks, picture].forEach(drop);
    [gasP, traceP, endP].forEach((p) => gl.deleteProgram(p));
    gl.deleteVertexArray(vao);
  };
}

/**
 * Singularity — a black hole and its tilted disk of glowing gas. Each pixel
 * traces a ray of light backwards through curved space, which is what lifts
 * the far side of the disk over the hole and draws the thin ring beneath it.
 * The gas orbits faster toward the middle and brightens as it comes toward
 * you. WebGL2, no libraries.
 *
 * Fills any positioned box. The cursor tilts the view.
 */
export default function Singularity({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => start(ref.current!), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#000" }} />;
}
