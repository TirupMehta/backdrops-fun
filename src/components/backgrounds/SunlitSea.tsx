"use client";

import { useEffect, useRef } from "react";

/** The scene repeats after this many seconds: every wave is tuned to fit a whole number of times into it. */
const LOOP = 12;
/** Two patches of water, in metres, repeated in every direction: long swell, and the chop that rides on it. */
const TILES = [
  { size: 61, count: 30, short: 3.2, long: 30, spread: 0.75, steep: 0.031 },
  { size: 7.3, count: 34, short: 0.22, long: 3.4, spread: 1.5, steep: 0.030 },
];
const CELLS = 512;

/** Waves whose length divides the patch exactly, moving at the speed real water would carry them. */
function waves({ size, count, short, long, spread, steep }: (typeof TILES)[number], seed: number) {
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const length = long * Math.pow(short / long, (i + random() * 0.7) / count), angle = Math.PI / 2 + 0.28 + (random() + random() - 1) * spread;
    const nx = Math.round((Math.cos(angle) * size) / length), nz = Math.round((Math.sin(angle) * size) / length) || 1;
    const k = (2 * Math.PI * Math.hypot(nx, nz)) / size;
    const turns = Math.max(1, Math.round((Math.sqrt(9.81 * k) * LOOP) / (2 * Math.PI)));
    out.push(nx, nz, turns, (steep / k) * (0.7 + 0.6 * random()), random());
  }
  return out;
}

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
const float TAU=6.2831853, TILT=.16;       // TILT: where the horizon sits, up from the middle
in vec2 vUv; out vec4 color;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`;
const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* The shape of one patch: height, then its slope both ways. */
const PATCH = (count: number) => `${HEAD}
uniform vec4 uWave[${count}]; uniform float uPhase[${count}]; uniform float uTime,uSize;
void main(){
  vec3 sum=vec3(0.);
  for(int i=0;i<${count};i++){
    vec4 w=uWave[i]; float a=TAU*(dot(w.xy,vUv)-w.z*uTime/${LOOP}.+uPhase[i]);
    // Narrow at the crest and broad in the trough, as water is.
    float e=exp(sin(a)-1.), d=e*cos(a)*w.w*2.;
    sum+=vec3((e-.466)*2.*w.w,d*w.xy*TAU/uSize);
  }
  color=vec4(sum,1.);
}`;

const SEA = `${HEAD}
uniform sampler2D uSwell,uChop; uniform vec2 uSpan; uniform vec3 uSun; uniform float uTime,uPixel,uLow;
const float EYE=2.3, ZOOM=.42;
const mat2 SKEW=mat2(.829,.559,-.559,.829);
vec3 swell(vec2 p,float lod){ return textureLod(uSwell,p/${TILES[0].size.toFixed(1)},lod).xyz; }
vec3 chop(vec2 p,float lod){ return textureLod(uChop,p/${TILES[1].size.toFixed(1)},lod).xyz; }
// uLow runs from 0, sun up, to 1, sun gone. Three colours: day, golden hour, dusk.
vec3 hour(vec3 day,vec3 gold,vec3 dusk){ return mix(mix(day,gold,smoothstep(.05,.68,uLow)),dusk,smoothstep(.70,1.,uLow)); }
vec3 sky(vec3 d){
  float up=max(d.y,0.), near=max(0.,dot(d,uSun));
  vec3 c=mix(hour(vec3(.40,.50,.57),vec3(.62,.37,.25),vec3(.27,.145,.17)),hour(vec3(.055,.125,.33),vec3(.075,.115,.28),vec3(.016,.030,.105)),pow(smoothstep(0.,.62,up),.62));
  c=mix(c,hour(vec3(.80,.72,.62),vec3(1.15,.50,.17),vec3(.95,.27,.09)),mix(.34,.78,uLow)*exp(-up*9.)*pow(near,5.));
  return c+hour(vec3(1.,.84,.62),vec3(1.,.50,.20),vec3(.50,.13,.07))*(.13*pow(near,14.)+.30*pow(near,120.));
}
void main(){
  vec2 q=(vUv*2.-1.)*uSpan; vec3 d=normalize(vec3(q.x*ZOOM,(q.y-TILT)*ZOOM,-1.));
  vec3 behind=sky(d);
  // Thin high haze, so the sky isn't a plain ramp.
  if(d.y>0.){ vec2 h=d.xz/(d.y+.10); float a=TAU*uTime/${LOOP}.; vec2 o=vec2(cos(a),sin(a))*.05;
    float f=noise(h*vec2(.55,1.6)+o)*.55+noise(h*vec2(1.3,3.7)-o)*.30+noise(h*vec2(3.1,8.)+o*2.)*.15;
    behind=mix(behind,behind*1.12+hour(vec3(.055,.050,.045),vec3(.17,.065,.030),vec3(.09,.022,.030)),smoothstep(.50,.82,f)*smoothstep(.0,.10,d.y)*.55); }
  float far=-1.2/min(d.y,-1e-4);
  if(d.y>=-.0008){ color=vec4(behind,1.); return; }
  // Walk the ray down until it meets the water.
  float t=max(0.,(EYE-1.5)/-d.y), hit=0.; vec3 p; float h=0., back=t;
  for(int i=0;i<72;i++){
    p=vec3(0.,EYE,0.)+d*t; float lod=log2(max(1.,t*uPixel*${(CELLS / TILES[0].size).toFixed(2)}));
    h=swell(p.xz,lod).x+(t<60.?chop(SKEW*p.xz,log2(max(1.,t*uPixel*${(CELLS / TILES[1].size).toFixed(2)}))).x:0.);
    float gap=p.y-h; if(gap<.0015*t){ hit=1.; break; }
    back=t; t+=max(gap*.72,.0022*t); if(t>900.) break;
  }
  for(int i=0;i<4;i++){ float m=(back+t)*.5; vec3 a=vec3(0.,EYE,0.)+d*m; if(a.y>swell(a.xz,0.).x+chop(SKEW*a.xz,0.).x) back=m; else t=m; }
  p=vec3(0.,EYE,0.)+d*t;
  float lod=log2(max(1.,t*uPixel*2.2*${(CELLS / TILES[0].size).toFixed(2)})), fine=log2(max(1.,t*uPixel*2.2*${(CELLS / TILES[1].size).toFixed(2)}));
  vec3 a=swell(p.xz,lod), b=chop(SKEW*p.xz,fine), c=chop(SKEW*SKEW*p.xz*3.7,fine+1.9);
  vec2 slope=a.yz+b.yz*SKEW+(c.yz*SKEW*SKEW)*.62;
  // What is too small to see at this distance becomes roughness instead.
  float blur=smoothstep(6.,160.,t); vec3 n=normalize(vec3(-slope*mix(1.,.55,blur),1.).xzy);
  vec3 v=-d; float face=max(.02,dot(n,v));
  float rough=mix(.0035,.045,blur);
  float mirror=.02+.98*pow(1.-face,5.)/(1.+rough*22.);
  vec3 r=reflect(d,n); r.y=abs(r.y)+.02+rough; r=normalize(r);
  // Sunlight: a sharp glint near by, a shimmering path far away.
  vec3 m=normalize(v+uSun); float s=max(0.,dot(n,m)), k=rough*rough+.00004, q2=s*s*(k-1.)+1.;
  float glint=min(k/(3.14159*q2*q2)*.060,34.);
  // Light through the water: dark looking down, green where a crest is thin.
  float crest=smoothstep(-.25,.95,a.x+b.x), toward=pow(max(0.,dot(d,normalize(vec3(uSun.x,.05,uSun.z)))),3.);
  vec3 deep=mix(vec3(.004,.022,.045),vec3(.008,.050,.078),max(0.,n.y*.6+.2));
  deep+=vec3(.018,.150,.150)*crest*crest*(.28+.85*toward)*smoothstep(.0,.42,length(slope));
  deep*=mix(1.,.42,uLow);
  vec3 w=mix(deep,sky(r),clamp(mirror,0.,1.));
  w+=hour(vec3(1.,.90,.74),vec3(1.,.52,.20),vec3(1.,.28,.09))*smoothstep(-.018,.022,uSun.y)*glint*(.25+mirror*3.);
  w=mix(w,sky(vec3(d.x,.012,d.z)),smoothstep(70.,900.,t)*.72);
  color=vec4(min(w,vec3(30.)),1.);
}`;

const FINISH = `${HEAD}
uniform sampler2D uLight; uniform vec2 uSpan,uAt; uniform float uTime,uLow;
void main(){
  vec2 p=(vUv*2.-1.)*uSpan, q=p-uAt; float r=length(q), a=atan(q.y,q.x), b=TAU*uTime/${LOOP}.;
  vec3 c=texture(uLight,vUv).rgb, glow=vec3(0.);
  for(int i=0;i<5;i++){ float l=2.+float(i); vec2 o=.5*exp2(l)/vec2(textureSize(uLight,0));
    glow+=(textureLod(uLight,vUv+o,l).rgb+textureLod(uLight,vUv-o,l).rgb+textureLod(uLight,vUv+vec2(o.x,-o.y),l).rgb+textureLod(uLight,vUv+vec2(-o.x,o.y),l).rgb)*.25; }
  c+=max(vec3(0.),glow*.2-.32)*.42;
  // The sun: a small disc too bright to look at, melting into its own glare.
  float up=smoothstep(TILT-.05,TILT+.04,uAt.y);                 // how much of it is still showing
  float disc=smoothstep(mix(.044,.056,uLow),mix(.012,.047,uLow),r); disc*=disc*smoothstep(TILT-.003,TILT+.002,p.y);
  float halo=.0042/(r*r+.0014)+.30*exp(-r*7.)+.09*exp(-r*2.4);
  float fan=pow(noise(vec2(a*9.+3.,2.+.35*cos(b))),3.)*.8+pow(noise(vec2(a*23.+40.,7.+.5*sin(b))),4.);
  fan*=smoothstep(-3.14159,-2.8,a)*smoothstep(3.14159,2.8,a);
  float star=pow(abs(cos(a*3.+.35)),260.)+.45*pow(abs(cos(a*3.+.87)),420.);
  halo+=(fan*.50*exp(-r*11.)+star*.42*exp(-r*7.5))*smoothstep(.02,.06,r);
  vec3 tint=mix(vec3(1.,.90,.74),vec3(1.,.40,.12),smoothstep(.05,.85,uLow));
  c+=tint*halo*.80*up*mix(1.,.55,uLow)+mix(vec3(6.,5.7,5.2),vec3(3.4,1.05,.22),smoothstep(.15,.9,uLow))*disc;
  c=1.-exp(-c*1.42); c=pow(c,vec3(.94));
  vec2 v=vUv-.5; c*=1.-.42*dot(v,v);
  color=vec4(c+(hash(gl_FragCoord.xy)-.5)*.012,1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })!;
  // Without half-float targets the plain blue ground stays.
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
    const known = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (n: string) => known.get(n) ?? (known.set(n, gl.getUniformLocation(p, n)), known.get(n)!) };
  }
  function target(w: number, h: number, wrap: number): Target {
    const tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  const drop = (t?: Target) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } };
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const patches = TILES.map((tile, i) => {
    const w = waves(tile, 41 + i * 977), made = program(PATCH(tile.count));
    gl.useProgram(made.p);
    gl.uniform4fv(made.at("uWave"), Array.from({ length: tile.count }, (_, k) => w.slice(k * 5, k * 5 + 4)).flat());
    gl.uniform1fv(made.at("uPhase"), Array.from({ length: tile.count }, (_, k) => w[k * 5 + 4]));
    gl.uniform1f(made.at("uSize"), tile.size);
    return { ...made, to: target(light ? CELLS / 2 : CELLS, light ? CELLS / 2 : CELLS, gl.REPEAT) };
  });
  const seaP = program(SEA), endP = program(FINISH);
  let picture: Target | undefined, spanX = 16 / 9, spanY = 1, time = 0, sunX = -0.62, sunY = 0.56;

  function fill(to: Target | null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!to) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, to.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  function draw() {
    if (!picture) return;
    for (const { p, at, to } of patches) {
      gl.useProgram(p);
      gl.uniform1f(at("uTime"), time);
      fill(to);
    }
    // On a narrow screen the sun moves in, so it is never cropped away.
    const x = Math.max(-spanX * 0.72, Math.min(spanX * 0.72, sunX));
    gl.useProgram(seaP.p);
    patches.forEach(({ to }, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, to.tex);
      gl.uniform1i(seaP.at(i ? "uChop" : "uSwell"), i);
    });
    const low = Math.max(0, Math.min(1, (0.5 - sunY) / 0.4));
    gl.uniform1f(seaP.at("uLow"), low);
    const s = [x * 0.42, (sunY - 0.16) * 0.42, -1], l = Math.hypot(...s);
    gl.uniform3f(seaP.at("uSun"), s[0] / l, s[1] / l, s[2] / l);
    gl.uniform2f(seaP.at("uSpan"), spanX, spanY);
    gl.uniform1f(seaP.at("uTime"), time);
    gl.uniform1f(seaP.at("uPixel"), (2 * spanY * 0.42) / picture.h);
    fill(picture);
    gl.useProgram(endP.p);
    gl.uniform1i(endP.at("uLight"), 0);
    gl.uniform2f(endP.at("uSpan"), spanX, spanY);
    gl.uniform2f(endP.at("uAt"), x, sunY);
    gl.uniform1f(endP.at("uTime"), time);
    gl.uniform1f(endP.at("uLow"), low);
    fill(null);
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), shape = w / h, ratio = Math.min(devicePixelRatio, 2, 2200 / w);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    // Cover the box: the frame is cropped, never stretched.
    spanX = Math.min(16 / 9, shape);
    spanY = Math.min(1, 16 / 9 / shape);
    const k = Math.min(1, (light ? 800 : 1920) / canvas.width);
    drop(picture);
    picture = target(Math.max(1, Math.round(canvas.width * k)), Math.max(1, Math.round(canvas.height * k)), gl.CLAMP_TO_EDGE);
    draw();
  }

  const events = new AbortController(), aim = { x: sunX, y: sunY }, rest = { x: sunX, y: sunY };
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    aim.x = inside ? x * spanX * 0.7 : rest.x;
    // Toward the right it sinks, and past three quarters of the way it is gone.
    const t = Math.max(0, Math.min(1, (x + 0.1) / 0.75)), set = t * t * (3 - 2 * t);
    aim.y = inside ? (0.56 + y * 0.12) * (1 - set) + 0.09 * set : rest.y;
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, shown = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-1.1 * dt);
    last = now;
    time = (time + dt) % LOOP;
    sunX += (aim.x - sunX) * ease;
    sunY += (aim.y - sunY) * ease;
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
    [picture, ...patches.map((x) => x.to)].forEach(drop);
    [seaP, endP, ...patches].forEach(({ p }) => gl.deleteProgram(p));
    gl.deleteVertexArray(vao);
  };
}

/**
 * Sunlit Sea — open water rolling toward you under a low white sun. Sixty-four
 * waves move at the speeds real water gives them, and each pixel follows a
 * ray down to the surface to find what it reflects. WebGL2, no libraries.
 *
 * Fills any positioned box. The sun follows the cursor, and sets as you move right.
 */
export default function SunlitSea({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => start(ref.current!), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#27405f" }} />;
}
