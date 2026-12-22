"use client";

import { useEffect, useRef } from "react";

/** Everything repeats after this many seconds, so a recording loops without a seam. */
const LOOP = 12;

/* World units: y runs -1 to 1 and x -16/9 to 16/9 in a 16:9 box. */
const COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
const float TAU=6.2831853;
uniform float uTime;
uniform vec2 uView;     // half the visible world
uniform vec4 uHand;     // pointer position, and the push it has built up
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 spoke(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy)*2.4-1.2; }
// Gradient noise, about 0 to 1.
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.72*mix(mix(dot(spoke(i),f),dot(spoke(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(spoke(i+vec2(0,1)),f-vec2(0,1)),dot(spoke(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);
}
const mat2 TURN=mat2(.8,.6,-.6,.8);
// Goes round once a loop, so whatever it carries comes back.
vec2 orbit(float phase){ float a=TAU*(uTime/${LOOP}.+phase); return vec2(cos(a),sin(a)); }
float fbm(vec2 p,float phase){
  float s=0.,a=.5;
  for(int i=0;i<5;i++){ s+=a*noise(p+orbit(phase+float(i)*.21)*.16*(1.+float(i)*.35)); p=TURN*p*2.03+11.3; a*=.5; }
  return s/.97;
}
// The slow turning of the smoke, shared with the specks so they ride in it.
vec2 stir(vec2 p){
  vec2 w=vec2(noise(p*1.15+orbit(0.)*.30),noise(p*1.15+orbit(.3)*.30+19.7))-.5;
  w+=.5*(vec2(noise(p*2.5+orbit(.6)*.32+5.),noise(p*2.5+orbit(.1)*.32+41.))-.5);
  vec2 d=p-uHand.xy;
  return w-uHand.zw*exp(-dot(d,d)*9.);
}
`;

const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* First the smoke itself: thickness, loose threads, height and grain. */
const SMOKE = `${COMMON}
in vec2 vUv; out vec4 color;
void main(){
  vec2 p=(vUv*2.-1.)*uView;
  vec2 q=p+.40*stir(p);
  // Where the bank ends: it heaps up toward the sides and dips in the middle.
  float edge=-.40+.13*sin(p.x*1.9+.7)+.07*sin(p.x*4.1-1.)+.20*smoothstep(.5,1.8,abs(p.x+.1));
  float inside=(edge-p.y)/.50;
  // Cauliflower billows: folded noise, warped by a finer copy of itself.
  vec2 r=q*1.45+.42*(vec2(fbm(q*1.9,.1),fbm(q*1.9+27.,.4))-.5);
  float big=fbm(r,.2);
  float puff=0.,amp=.55; vec2 b=r*1.7+4.;
  for(int i=0;i<5;i++){ puff+=amp*(1.-abs(2.*noise(b+orbit(.7+float(i)*.17)*.14)-1.)); b=TURN*b*2.1+7.7; amp*=.48; }
  float fold=1.-abs(2.*noise(r*1.25+orbit(.8)*.12+8.)-1.);
  float mass=inside+(big-.5)*2.9+(puff-.80)*1.25;
  float thick=smoothstep(-.10,1.25,mass);
  // Tall strands combed up through some of the billows.
  vec2 h=vec2(q.x*9.+2.2*noise(q*2.6),q.y*1.7);
  float strand=1.-abs(2.*fbm(h,.5)-1.);
  float hang=smoothstep(-.95,-.45,p.y);
  thick*=mix(1.,.34+.80*pow(strand,2.),hang*.72*smoothstep(.30,.62,noise(q*1.3+50.)));
  // Beyond the edge only threads are left. They follow contours, so some close into loops.
  vec2 t=p+.50*stir(p*1.1+3.);
  float line=noise(t*1.55+2.4), fine=fbm(t*5.5+9.,.3);
  float band=smoothstep(-1.15,-.25,mass)*smoothstep(.45,-.05,mass);
  float field=line-.5+.085*(fine-.5);
  // Divided by its slope, the contour keeps one width instead of pooling where the noise is flat.
  float away=abs(field)/max(length(vec2(noise(t*1.55+2.4+vec2(.03,0.))-line,noise(t*1.55+2.4+vec2(0.,.03))-line))/.03*1.55,.55);
  float width=.012+.050*pow(noise(t*2.6+13.),2.2);
  float loop=smoothstep(width,0.,away)*(.12+1.5*fine*fine*1.4);
  float web=pow(1.-abs(2.*fbm(t*3.2+31.,.9)-1.),9.);
  float threads=band*(loop*.75+web*.55)*smoothstep(1.05,.40,p.y-edge);
  float lift=big*.80+puff*.62+fold*.16;
  float grain=fbm(q*9.+3.,.6)*.6+noise(q*47.)*.4;
  color=vec4(thick,threads,lift*thick,grain);
}`;

/* Then the light: from the upper left, dimmed by the smoke it has to cross. */
const LIGHT = `${COMMON}
in vec2 vUv; out vec4 color; uniform sampler2D uSmoke; uniform vec2 uCell;
void main(){
  vec4 s=texture(uSmoke,vUv); vec2 p=(vUv*2.-1.)*uView;
  vec2 e=uCell*5.;
  vec2 slope=vec2(texture(uSmoke,vUv+vec2(e.x,0.)).z-texture(uSmoke,vUv-vec2(e.x,0.)).z,texture(uSmoke,vUv+vec2(0.,e.y)).z-texture(uSmoke,vUv-vec2(0.,e.y)).z);
  vec3 n=normalize(vec3(-slope*5.2,1.));
  float lit=max(0.,dot(n,normalize(vec3(-.45,.66,.60))));
  float shade=0.;
  vec2 way=normalize(vec2(-.5,.8))/uView*.5;
  for(int i=1;i<=9;i++){ float k=float(i)*.030; shade+=max(0.,texture(uSmoke,vUv+way*k).z-s.z-k*.55); }
  shade=exp(-shade*.95);
  float body=s.x, glow=body*(.16+.62*lit+.42*smoothstep(.75,1.25,s.z))*(.40+.60*shade);
  // Paler and greyer on the left, more saturated to the right.
  float pale=smoothstep(.5,-1.5,p.x)*smoothstep(-1.2,-.3,p.y);
  vec3 deep=vec3(.012,.055,.21), mid=mix(vec3(.05,.33,.62),vec3(.15,.31,.50),pale), high=mix(vec3(.34,.76,.95),vec3(.70,.80,.93),pale);
  vec3 col=deep*smoothstep(0.,.28,body);
  col=mix(col,mid,smoothstep(.06,.52,glow));
  col=mix(col,high,smoothstep(.40,1.08,glow));
  col+=vec3(.02,.10,.09)*body*smoothstep(.4,.7,noise(p*1.4+6.));
  col*=.62+.78*s.w;
  col+=mix(vec3(.02,.10,.42),vec3(.20,.56,.88),smoothstep(.15,.85,s.y))*s.y*.85*(.4+1.2*s.w);
  color=vec4(col,1.);
}`;

const SPECK_VERT = `${COMMON}
uniform sampler2D uSmoke; uniform float uDot;
out float vLight; out float vSoft; out float vPale;
void main(){
  float id=float(gl_VertexID);
  vec2 a=vec2(mod(id,419.),floor(id/419.));
  vec2 home=(vec2(hash(a+.37),hash(a+57.1))*2.-1.)*vec2(1.95,1.15);
  float own=hash(a+113.7), size=pow(hash(a+201.3),16.), near=hash(a+307.9)*(size>.05?1.:.9);
  vec2 ring=vec2(cos(TAU*(uTime/${LOOP}.+own)),sin(TAU*(uTime/${LOOP}.+own*3.)));
  vec2 p=home-.55*stir(home)+ring*(.012+.03*near);
  vec4 s=textureLod(uSmoke,p/uView*.5+.5,0.);
  // They crowd along the brightest folds and thin out into the dark.
  float crowd=smoothstep(.42,.72,noise(home*3.1+17.));
  float held=s.x*(.25+1.1*crowd)+s.y*1.3+.11*smoothstep(.75,-.4,p.y)*step(.72,own);
  float wink=.72+.28*sin(TAU*(uTime/${LOOP}.*(1.+floor(own*4.))+own*7.));
  vLight=held*(.06+.20*own*own*own+1.9*size)*wink;
  float blur=near>.985?1.:0.;
  vSoft=blur; vPale=own;
  gl_Position=vLight<.012?vec4(3.):vec4(p/uView,0.,1.);
  gl_PointSize=max(1.5,uDot*(1.2+5.*size+blur*(3.+3.*own)));
  vLight*=mix(1.,.28,blur);
}`;
const SPECK_FRAG = `#version 300 es
precision highp float;
in float vLight; in float vSoft; in float vPale; out vec4 color;
void main(){
  float d=length(gl_PointCoord*2.-1.);
  float a=mix(smoothstep(1.,.15,d),smoothstep(1.,.75,d),vSoft);
  color=vec4(mix(vec3(.42,.80,1.),vec3(.92,.98,1.),vPale)*a*vLight*1.5,1.);
}`;

const FINISH = `${COMMON}
in vec2 vUv; out vec4 color; uniform sampler2D uPicture;
void main(){
  vec3 col=textureLod(uPicture,vUv,0.).rgb;
  // Three reduced copies make the bloom.
  col+=.10*textureLod(uPicture,vUv,3.).rgb+.09*textureLod(uPicture,vUv,4.5).rgb;
  col=1.-exp(-col*1.32);
  vec2 q=vUv-.5; col*=1.-.38*dot(q,q);
  col+=(hash(gl_FragCoord.xy)-.5)*.011;
  color=vec4(col,1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })!;
  // Without half-float targets the dark ground stays.
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;
  const light = canvas.clientWidth < 640, specks = light ? 45000 : 120000;

  function program(vertex: string, fragment: string) {
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || "Shader failed");
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || "Link failed");
    const known = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (n: string) => known.get(n) ?? (known.set(n, gl.getUniformLocation(p, n)), known.get(n)!) };
  }
  function target(w: number, h: number, mips: boolean): Target {
    const tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  const drop = (t?: Target) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } };

  const smokeP = program(VERT, SMOKE), lightP = program(VERT, LIGHT), speckP = program(SPECK_VERT, SPECK_FRAG), endP = program(VERT, FINISH);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  let smoke: Target | undefined, picture: Target | undefined;
  let time = 0, viewX = 16 / 9, viewY = 1;
  const hand = { x: 9, y: 9, on: 0 }, felt = { x: 9, y: 9, vx: 0, vy: 0 };

  function pass({ p, at }: ReturnType<typeof program>, to?: Target, from?: [string, Target]) {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    gl.uniform1f(at("uTime"), time);
    gl.uniform2f(at("uView"), viewX, viewY);
    gl.uniform4f(at("uHand"), felt.x, felt.y, felt.vx, felt.vy);
    if (from) {
      gl.bindTexture(gl.TEXTURE_2D, from[1].tex);
      gl.uniform1i(at(from[0]), 0);
    }
  }
  function draw() {
    if (!smoke || !picture) return;
    pass(smokeP, smoke);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(lightP, picture, ["uSmoke", smoke]);
    gl.uniform2f(lightP.at("uCell"), 1 / smoke.w, 1 / smoke.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pass(speckP, picture, ["uSmoke", smoke]);
    gl.uniform1f(speckP.at("uDot"), canvas.height / viewY / 1080);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, specks);
    gl.disable(gl.BLEND);
    gl.bindTexture(gl.TEXTURE_2D, picture.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    pass(endP, undefined, ["uPicture", picture]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), shape = w / h, frame = 16 / 9;
    const ratio = Math.min(devicePixelRatio, 2, 2400 / w);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    // Cover the box: the frame is cropped, never stretched.
    viewX = shape > frame ? frame : shape;
    viewY = shape > frame ? frame / shape : 1;
    [smoke, picture].forEach(drop);
    // Smoke is soft, so it is worked out at up to 1200px and scaled up. The specks stay at full size.
    const k = Math.min(1, (light ? 640 : 1200) / canvas.width);
    smoke = target(Math.max(1, Math.round(canvas.width * k)), Math.max(1, Math.round(canvas.height * k)), false);
    picture = target(canvas.width, canvas.height, true);
    draw();
  }

  const events = new AbortController();
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const u = ((e.clientX - b.left) / b.width) * 2 - 1, v = 1 - ((e.clientY - b.top) / b.height) * 2;
    const inside = Math.abs(u) <= 1 && Math.abs(v) <= 1, x = u * viewX, y = v * viewY;
    if (inside && hand.on) {
      felt.vx += (x - hand.x) * 0.5;
      felt.vy += (y - hand.y) * 0.5;
      const push = Math.hypot(felt.vx, felt.vy);
      if (push > 0.28) { felt.vx *= 0.28 / push; felt.vy *= 0.28 / push; }
    } else if (inside) { felt.x = x; felt.y = y; }
    hand.on = inside ? 1 : 0;
    hand.x = x; hand.y = y;
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, shown = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time = (time + dt) % LOOP;
    // The smoke gives way slowly and takes a couple of seconds to settle.
    if (hand.on) { const k = 1 - Math.exp(-6 * dt); felt.x += (hand.x - felt.x) * k; felt.y += (hand.y - felt.y) * k; }
    const rest = Math.exp(-1.3 * dt);
    felt.vx *= rest; felt.vy *= rest;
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
    [smoke, picture].forEach(drop);
    [smokeP, lightP, speckP, endP].forEach(({ p }) => gl.deleteProgram(p));
    gl.deleteVertexArray(vao);
  };
}

/**
 * Cerulean — a bank of blue smoke turning over along the bottom of the frame,
 * fraying upward into threads and loops against black, with specks glinting
 * through it. The top stays dark, so there is room for words. WebGL2, no
 * libraries.
 *
 * Fills any positioned box. Sweep the cursor through the smoke to push it.
 */
export default function Cerulean({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => start(ref.current!), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#010307" }} />;
}
