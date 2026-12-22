"use client";

import { useEffect, useRef } from "react";

/* World units: y runs -1 to 1 and x -16/9 to 16/9 in a 16:9 box. The water
   reaches a little past the frame, so nothing appears or vanishes in view. */
const HALF_X = 2.05, HALF_Y = 1.18;
/** Every LOOP seconds each body stands exactly where the one ahead of it stood, so the scene comes round again. */
const LOOP = 12;
const PER_ROUTE = 3;
const STEP = 1 / 60;

/** Three routes through the frame, all beginning and ending outside it. The last number is the body's radius. */
const ROUTES: { path: [number, number][]; size: number }[] = [
  { path: [[3, 1.25], [1.75, 0.72], [0.72, 0.42], [-0.12, -0.12], [-0.98, -0.42], [-1.9, -0.95], [-3, -1.7]], size: 0.33 },
  { path: [[-3, -0.1], [-2, 0.12], [-1.42, 0.52], [-0.78, 0.66], [-0.2, 1.02], [0.3, 1.7], [0.6, 2.4]], size: 0.27 },
  { path: [[3.2, -0.5], [2.3, -0.3], [1.5, -0.5], [0.85, -0.42], [0.35, -0.86], [-0.2, -1.5], [-0.6, -2.4]], size: 0.24 },
];
const BODIES = ROUTES.length * PER_ROUTE;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
const vec2 HALF=vec2(${HALF_X},${HALF_Y});
const float TAU=6.2831853;
uniform float uTime;                 // seconds into the loop
uniform vec4 uBody[${BODIES}];       // position and velocity
uniform vec2 uKind[${BODIES}];       // radius, and an angle that sets it apart
uniform vec4 uHand;                  // pointer position and velocity
uniform float uTouch;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .5*noise(p)+.27*noise(p*2.03+7.)+.15*noise(p*4.1+3.)+.08*noise(p*8.2+1.); }
// Goes round once a loop, so anything it moves comes back.
vec2 orbit(float k){ return vec2(cos(TAU*uTime*k/${LOOP}.),sin(TAU*uTime*k/${LOOP}.)); }
vec2 world(vec2 uv){ return (uv*2.-1.)*HALF; }
vec2 sheet(vec2 p){ return p/HALF*.5+.5; }
// A point as the body sees it: x ahead, y to its side, in body radii.
vec2 local(vec2 d,vec2 v,float r){ vec2 f=normalize(v+1e-5); return vec2(dot(d,f),dot(d,vec2(-f.y,f.x)))/r; }
`;

const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

const FLOW = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uFlow;
float psi(vec2 p){ return noise(p*2.3+orbit(1.)*.9)+.5*noise(p*5.1-orbit(1.)*1.1+9.); }
void main(){
  vec2 p=world(vUv), v=texture(uFlow,sheet(p-texture(uFlow,vUv).xy*${STEP})).xy;
  v*=exp(-.55*${STEP});
  // Slow eddies everywhere, then the drag of each passing body.
  float e=.02; vec2 eddy=vec2(psi(p+vec2(0,e))-psi(p-vec2(0,e)),-(psi(p+vec2(e,0))-psi(p-vec2(e,0))))/(2.*e);
  v+=eddy*.045*${STEP};
  for(int i=0;i<${BODIES};i++){
    vec2 d=p-uBody[i].xy; float r=uKind[i].x;
    vec2 q=local(d,uBody[i].zw,r);
    float front=smoothstep(-.9,.5,q.x);
    v=mix(v,uBody[i].zw*mix(-.25,1.2,front),exp(-dot(d,d)/(r*r)*1.5)*min(1.,7.*${STEP}));
    // A little unsteadiness, so the wake curls.
    v+=vec2(-uBody[i].w,uBody[i].z)*(noise(p*7.+orbit(2.)+float(i))-.5)*exp(-dot(d,d)/(r*r))*2.4*${STEP};
  }
  vec2 h=p-uHand.xy; v+=uHand.zw*exp(-dot(h,h)*34.)*uTouch*6.*${STEP};
  vec2 wall=smoothstep(vec2(0.),vec2(.04),vUv)*smoothstep(vec2(0.),vec2(.04),1.-vUv);
  color=vec4(v*wall.x*wall.y,0.,1.);
}`;

/* Water can't pile up. These three passes find the pressure that keeps it from doing so, and take it out of the flow. */
const DIVERGE = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uFlow; uniform vec2 uCell;
void main(){
  vec2 x=vec2(uCell.x,0.),y=vec2(0.,uCell.y);
  color=vec4(.5*(texture(uFlow,vUv+x).x-texture(uFlow,vUv-x).x+texture(uFlow,vUv+y).y-texture(uFlow,vUv-y).y),0.,0.,1.);
}`;
const PRESSURE = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uPress,uDiv; uniform vec2 uCell;
void main(){
  vec2 x=vec2(uCell.x,0.),y=vec2(0.,uCell.y);
  color=vec4((texture(uPress,vUv+x).x+texture(uPress,vUv-x).x+texture(uPress,vUv+y).x+texture(uPress,vUv-y).x-texture(uDiv,vUv).x)*.25,0.,0.,1.);
}`;
const RELEASE = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uFlow,uPress; uniform vec2 uCell;
void main(){
  vec2 x=vec2(uCell.x,0.),y=vec2(0.,uCell.y);
  color=vec4(texture(uFlow,vUv).xy-.5*vec2(texture(uPress,vUv+x).x-texture(uPress,vUv-x).x,texture(uPress,vUv+y).x-texture(uPress,vUv-y).x),0.,1.);
}`;

/* Red is the glowing body, green its warm heart, blue the grain of its fibres. */
const INK = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uFlow,uInk;
void main(){
  vec2 p=world(vUv), v=texture(uFlow,vUv).xy;
  // Each body also breathes its light outward, which combs it into feathers.
  for(int i=0;i<${BODIES};i++){
    vec2 d=p-uBody[i].xy; float r=uKind[i].x, l=length(d);
    v+=d/(l+.02)*.075*exp(-l*l/(r*r)*1.1)*smoothstep(0.,.8*r,l);
  }
  vec3 ink=texture(uInk,sheet(p-v*${STEP})).xyz;
  ink.xy*=exp(-vec2(.25,.75)*${STEP});
  ink.xy=max(ink.xy-vec2(.012,.03)*${STEP},0.);
  for(int i=0;i<${BODIES};i++){
    float r=uKind[i].x, id=uKind[i].y; vec2 q=local(p-uBody[i].xy,uBody[i].zw,r);
    q.x*=q.x<0.?.62:1.12;                                   // blunt ahead, drawn out behind
    float l=length(q); if(l>1.6) continue;
    vec2 turn=orbit(1.)*.8+id*3.;
    // Feathers: strands that start some way out from the middle and fray at the edge.
    float a=atan(q.y,q.x)+.5*(noise(q*2.+turn)-.5);
    float strand=noise(vec2(a*9.+turn.x,l*1.6+turn.y))*.5+noise(vec2(a*23.-turn.y,l*2.6+turn.x))*.32+noise(vec2(a*51.,l*3.+id))*.18;
    float comb=mix(.5,strand,smoothstep(.22,.72,l));
    float cloud=fbm(q*2.1+turn+4.);
    float body=smoothstep(1.02,.22,l+(comb-.5)*.75+(cloud-.45)*.5);
    float glow=body*(.18+.95*cloud+.75*(comb-.3))*(1.15+.35*sin(id*5.));
    ink.x+=max(0.,glow-ink.x)*min(1.,3.6*${STEP});
    // Fibres run along the body, so the wake pulls them into long threads.
    float fibre=noise(vec2(q.x*2.2+turn.x*2.,q.y*15.+3.*noise(q*2.4+turn)))*.6+noise(vec2(q.x*4.-turn.y*3.,q.y*34.+id))*.4;
    fibre=mix(comb,fibre,smoothstep(.45,-.45,q.x));
    ink.z=mix(ink.z,smoothstep(.22,.78,fibre),body*min(1.,5.*${STEP}));
    vec2 c=q*1.25+vec2(.12,.2*sin(id*3.))+.35*(vec2(noise(q*3.+turn),noise(q*3.+turn+9.))-.5);
    ink.y+=max(0.,exp(-dot(c,c)*6.5)*(.10+1.35*cloud+.15*fibre)-ink.y)*min(1.,3.5*${STEP});
  }
  color=vec4(ink,1.);
}`;

/* Every speck has a home. Bodies shove it aside, the water carries it, and it drifts back. */
const SPECKS = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uSpecks,uFlow; uniform float uReset;
vec2 home(vec2 cell){
  vec2 h=vec2(hash(cell+.5),hash(cell+71.3));
  vec2 p=(h*2.-1.)*HALF;
  // Gathered loosely into drifts.
  return p+.16*(vec2(noise(p*4.),noise(p*4.+31.))-.5)+.05*(vec2(noise(p*13.),noise(p*13.+17.))-.5);
}
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy); vec2 h=home(vec2(at));
  if(uReset>.5){ color=vec4(h,0.,0.); return; }
  vec4 s=texelFetch(uSpecks,at,0); vec2 p=s.xy, old=p;
  float own=hash(vec2(at)+13.7);
  p+=texture(uFlow,sheet(p)).xy*(.75+.4*own)*${STEP};
  p+=(h-p)*(1.-exp(-(.16+.22*own)*${STEP}));
  float lit=0.;
  for(int i=0;i<${BODIES};i++){
    vec2 d=p-uBody[i].xy; float r=uKind[i].x, id=uKind[i].y;
    vec2 f=normalize(uBody[i].zw+1e-5), q=local(d,uBody[i].zw,r);
    float a=atan(q.y,q.x), l=length(q);
    vec2 turn=orbit(1.)*.55+id*2.;
    float shell=1.08+.34*(noise(vec2(cos(a),sin(a))*1.6+turn)-.5)+.10*(noise(vec2(cos(a),sin(a))*5.+turn*2.)-.5)+.03*(noise(vec2(cos(a),sin(a))*22.+turn*3.)-.5);
    shell-=.18*max(0.,q.x)/(l+.01);
    // The shell is open behind, so specks slide round its shoulders and spill into the wake.
    float lean=.55*sin(id*4.+TAU*uTime/${LOOP}.);
    float closed=smoothstep(-.35,.45,cos(a-lean)+.30*(own-.5)+.7*(noise(vec2(a*1.7,0.)+turn)-.5));
    shell*=closed; shell+=(.030+.16*(1.-closed))*(own*own*own-.1);
    if(l<shell){ vec2 dir=d/(length(d)+1e-4); p+=dir*(shell-l)*r*(1.-exp(-14.*${STEP})); }
    lit=max(lit,closed*exp(-pow((l-shell)*7.,2.)));
  }
  vec2 g=p-uHand.xy; float gl=length(g); if(gl<.15) p+=g/(gl+1e-4)*(.15-gl)*uTouch*8.*${STEP};
  float speed=length(p-old)/${STEP};
  float heat=max(lit,smoothstep(.07,.40,speed)*.62);
  heat=mix(s.z,heat,heat>s.z?.22:.009);
  color=vec4(p,heat,own);
}`;

const SPECK_VERT = `${HEAD}
uniform sampler2D uSpecks; uniform vec2 uView; uniform float uDot; uniform int uWide;
out float vLight; out float vHeat;
void main(){
  vec4 s=texelFetch(uSpecks,ivec2(gl_VertexID%uWide,gl_VertexID/uWide),0);
  gl_Position=vec4(s.xy/uView,0.,1.);
  float own=s.w, rare=pow(hash(vec2(own*91.7,own*37.1)),12.);
  float murk=smoothstep(.42,.75,fbm(s.xy*2.2+3.));
  float wink=.7+.3*sin(TAU*(uTime/${LOOP}.*(2.+floor(own*4.))+own*9.));
  vHeat=s.z;
  vLight=(.012+.05*murk*(.3+.7*own)+.72*s.z*s.z*(.3+.7*own)+rare*.55*(.18+s.z))*wink;
  gl_PointSize=uDot*(1.+.7*rare+.35*s.z);
}`;
const SPECK_FRAG = `#version 300 es
precision highp float;
in float vLight; in float vHeat; out vec4 color;
void main(){
  vec2 q=gl_PointCoord*2.-1.; float d=max(0.,1.-dot(q,q));
  color=vec4(mix(vec3(.05,.09,.55),vec3(.50,.80,1.),smoothstep(.0,.6,vHeat))*vLight*d,1.);
}`;

const BLUR = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uFrom; uniform vec2 uAlong; uniform float uLod;
void main(){
  vec3 c=textureLod(uFrom,vUv,uLod).rgb*.20; float w=.20;
  for(int i=1;i<=6;i++){ float k=.17*exp(-float(i*i)/14.); c+=k*(textureLod(uFrom,vUv+uAlong*float(i),uLod).rgb+textureLod(uFrom,vUv-uAlong*float(i),uLod).rgb); w+=2.*k; }
  color=vec4(c/w,1.);
}`;

const SHOW = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uInk,uDots,uBloom; uniform vec2 uView;
void main(){
  vec2 p=(vUv*2.-1.)*uView; vec3 ink=texture(uInk,sheet(p)).xyz;
  // Fine fibres, drawn along the edges the flow has already made.
  float e=.006; vec2 slope=vec2(texture(uInk,sheet(p+vec2(e,0))).x-texture(uInk,sheet(p-vec2(e,0))).x,texture(uInk,sheet(p+vec2(0,e))).x-texture(uInk,sheet(p-vec2(0,e))).x);
  float d=ink.x*(1.+.9*clamp(dot(slope,vec2(-.5,.8)),-.35,.6))*(.62+.80*ink.z), warm=ink.y*(.85+.3*ink.z);
  vec3 col=vec3(.002,.003,.014)+vec3(.004,.006,.07)*smoothstep(.40,.8,fbm(p*1.7+orbit(1.)*.12))*1.1;
  col+=vec3(.035,.05,.36)*smoothstep(0.,.30,d);
  col+=vec3(.17,.23,.68)*smoothstep(.10,.62,d);
  col+=vec3(.62,.60,.42)*smoothstep(.42,1.05,d);
  // Amber at the rim of the heart, wine red inside it, both lit through by the body.
  vec3 ember=mix(vec3(.92,.50,.20),vec3(.55,.17,.22),smoothstep(.38,.85,warm));
  col=mix(col,ember*(.25+.85*d),smoothstep(.12,.60,warm)*.78);
  col+=texture(uDots,vUv).rgb+texture(uBloom,vUv).rgb*vec3(.7,.88,1.25)*.95;
  col=1.-exp(-col*1.45);
  vec2 q=vUv-.5; col*=1.-.55*dot(q,q);
  col+=(hash(gl_FragCoord.xy)-.5)*.010;
  color=vec4(col,1.);
}`;

/** A smooth point on a route, u from 0 to 1. */
function along(path: [number, number][], u: number): [number, number] {
  const n = path.length - 1, f = Math.min(0.99999, Math.max(0, u)) * n, k = Math.floor(f), t = f - k;
  const at = (i: number) => path[Math.min(n, Math.max(0, i))];
  const mix = (c: 0 | 1) => {
    const a = at(k - 1)[c], b = at(k)[c], d = at(k + 1)[c], e = at(k + 2)[c];
    return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
  };
  return [mix(0), mix(1)];
}

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  // Without float targets there is nothing to simulate on: the dark ground stays.
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return;
  const light = canvas.clientWidth < 640;
  const wide = light ? 300 : 512, count = wide * wide;

  const made: (() => void)[] = [];
  function program(vertex: string, fragment: string) {
    const p = gl!.createProgram()!;
    for (const [type, source] of [[gl!.VERTEX_SHADER, vertex], [gl!.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl!.createShader(type)!;
      gl!.shaderSource(s, source);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw Error(gl!.getShaderInfoLog(s) || "Shader failed");
      gl!.attachShader(p, s);
      gl!.deleteShader(s);
    }
    gl!.linkProgram(p);
    if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) throw Error(gl!.getProgramInfoLog(p) || "Link failed");
    made.push(() => gl!.deleteProgram(p));
    const known = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (n: string) => known.get(n) ?? (known.set(n, gl!.getUniformLocation(p, n)), known.get(n)!) };
  }
  type Program = ReturnType<typeof program>;

  function target(w: number, h: number, inner: number, format: number, type: number, filter: number): Target {
    const tex = gl!.createTexture()!, fbo = gl!.createFramebuffer()!;
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, inner, w, h, 0, format, type, null);
    for (const [k, v] of [[gl!.TEXTURE_MIN_FILTER, filter], [gl!.TEXTURE_MAG_FILTER, filter], [gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE], [gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE]]) gl!.texParameteri(gl!.TEXTURE_2D, k, v);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
    gl!.clearColor(0, 0, 0, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    return { tex, fbo, w, h };
  }
  const drop = (t?: Target) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } };
  const half = (w: number, h: number) => target(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR);
  const pair = (make: () => Target) => ({ now: make(), next: make() });
  const swap = (t: { now: Target; next: Target }) => { [t.now, t.next] = [t.next, t.now]; };

  const flowP = program(VERT, FLOW), divP = program(VERT, DIVERGE), pressP = program(VERT, PRESSURE), freeP = program(VERT, RELEASE);
  const inkP = program(VERT, INK), specksP = program(VERT, SPECKS), dotsP = program(SPECK_VERT, SPECK_FRAG), blurP = program(VERT, BLUR), showP = program(VERT, SHOW);

  const FW = 320, FH = 184;
  const flow = pair(() => half(FW, FH)), press = pair(() => half(FW, FH)), div = half(FW, FH);
  const ink = pair(() => (light ? half(768, 442) : half(1280, 736)));
  const specks = pair(() => target(wide, wide, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST));
  let dots: Target | undefined, bloomA: Target | undefined, bloomB: Target | undefined;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  /* ── the bodies ── */
  let time = 0;
  const body = new Float32Array(BODIES * 4), kind = new Float32Array(BODIES * 2);
  function place(t: number) {
    ROUTES.forEach(({ path, size }, r) => {
      for (let i = 0; i < PER_ROUTE; i++) {
        const u = (i + t / LOOP) / PER_ROUTE, k = r * PER_ROUTE + i, e = 0.002;
        const spot = (v: number) => {
          const [x, y] = along(path, v), a = 2 * Math.PI * v * PER_ROUTE;
          return [x + 0.05 * Math.sin(a * 2 + r), y + 0.06 * Math.sin(a + r * 2)];
        };
        const [x, y] = spot(u), [x0, y0] = spot(u - e), [x1, y1] = spot(u + e);
        const rate = 1 / (2 * e * PER_ROUTE * LOOP);
        body.set([x, y, (x1 - x0) * rate, (y1 - y0) * rate], k * 4);
        // A slow pulse, like a swimming bell.
        kind.set([size * (1 + 0.07 * Math.sin(2 * Math.PI * (t / LOOP) * 3 + r * 2)), r * 1.9 + 0.7], k * 2);
      }
    });
  }

  const hand = { x: 9, y: 9, vx: 0, vy: 0, on: 0 }, seen = { x: 9, y: 9, vx: 0, vy: 0, touch: 0 };
  function pass(p: Program, to: Target | null, textures: Record<string, Target> = {}) {
    gl!.useProgram(p.p);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, to?.fbo ?? null);
    gl!.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    gl!.uniform1f(p.at("uTime"), time);
    gl!.uniform4fv(p.at("uBody"), body);
    gl!.uniform2fv(p.at("uKind"), kind);
    gl!.uniform4f(p.at("uHand"), seen.x, seen.y, seen.vx, seen.vy);
    gl!.uniform1f(p.at("uTouch"), seen.touch);
    Object.entries(textures).forEach(([name, t], i) => {
      gl!.activeTexture(gl!.TEXTURE0 + i);
      gl!.bindTexture(gl!.TEXTURE_2D, t.tex);
      gl!.uniform1i(p.at(name), i);
    });
  }
  const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  function step() {
    time = (time + STEP) % LOOP;
    place(time);
    seen.touch += (hand.on - seen.touch) * 0.06;
    if (hand.on) { seen.x = hand.x; seen.y = hand.y; }
    seen.vx = hand.vx; seen.vy = hand.vy;
    hand.vx *= 0.9; hand.vy *= 0.9;

    pass(flowP, flow.next, { uFlow: flow.now }); fill(); swap(flow);
    pass(divP, div, { uFlow: flow.now }); gl!.uniform2f(divP.at("uCell"), 1 / FW, 1 / FH); fill();
    for (let i = 0; i < 14; i++) {
      pass(pressP, press.next, { uPress: press.now, uDiv: div }); gl!.uniform2f(pressP.at("uCell"), 1 / FW, 1 / FH); fill(); swap(press);
    }
    pass(freeP, flow.next, { uFlow: flow.now, uPress: press.now }); gl!.uniform2f(freeP.at("uCell"), 1 / FW, 1 / FH); fill(); swap(flow);
    pass(inkP, ink.next, { uFlow: flow.now, uInk: ink.now }); fill(); swap(ink);
    pass(specksP, specks.next, { uSpecks: specks.now, uFlow: flow.now }); gl!.uniform1f(specksP.at("uReset"), 0); fill(); swap(specks);
  }

  let viewX = 16 / 9, viewY = 1;
  function draw() {
    if (!dots || !bloomA || !bloomB) return;
    pass(dotsP, dots, { uSpecks: specks.now });
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.uniform2f(dotsP.at("uView"), viewX, viewY);
    gl!.uniform1f(dotsP.at("uDot"), Math.max(1.6, (canvas.height / viewY / 1080) * 2.5));
    gl!.uniform1i(dotsP.at("uWide"), wide);
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE);
    gl!.drawArrays(gl!.POINTS, 0, count);
    gl!.disable(gl!.BLEND);
    gl!.bindTexture(gl!.TEXTURE_2D, dots.tex);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    pass(blurP, bloomA, { uFrom: dots }); gl!.uniform2f(blurP.at("uAlong"), 1 / bloomA.w, 0); gl!.uniform1f(blurP.at("uLod"), 2); fill();
    pass(blurP, bloomB, { uFrom: bloomA }); gl!.uniform2f(blurP.at("uAlong"), 0, 1 / bloomA.h); gl!.uniform1f(blurP.at("uLod"), 0); fill();
    pass(showP, null, { uInk: ink.now, uDots: dots, uBloom: bloomB }); gl!.uniform2f(showP.at("uView"), viewX, viewY); fill();
  }

  // Start with the water already moving, so the first frame is complete.
  place(0);
  pass(specksP, specks.now); gl.uniform1f(specksP.at("uReset"), 1); fill();
  for (let i = 0; i < 360; i++) step();

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    const ratio = Math.min(devicePixelRatio, 2, 2200 / w);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    // Cover the box: the frame is cropped, never stretched.
    const shape = w / h, frame = 16 / 9;
    viewX = shape > frame ? frame : shape;
    viewY = shape > frame ? frame / shape : 1;
    [dots, bloomA, bloomB].forEach(drop);
    const bw = Math.max(1, canvas.width >> 2), bh = Math.max(1, canvas.height >> 2);
    dots = half(canvas.width, canvas.height);
    gl!.bindTexture(gl!.TEXTURE_2D, dots.tex);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    bloomA = half(bw, bh);
    bloomB = half(bw, bh);
    draw();
  }

  /* ── pointer ── */
  const events = new AbortController();
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const u = ((e.clientX - b.left) / b.width) * 2 - 1, v = 1 - ((e.clientY - b.top) / b.height) * 2;
    const inside = Math.abs(u) <= 1 && Math.abs(v) <= 1, x = u * viewX, y = v * viewY;
    if (inside && hand.on) {
      hand.vx = Math.max(-3, Math.min(3, hand.vx + (x - hand.x) * 12));
      hand.vy = Math.max(-3, Math.min(3, hand.vy + (y - hand.y) * 12));
    }
    hand.on = inside ? 1 : 0;
    if (inside) { hand.x = x; hand.y = y; }
  }, { signal: events.signal, passive: true });

  /* ── clock ── */
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, owed = 0, shown = false;
  function tick(now: number) {
    owed = Math.min(owed + (last ? (now - last) / 1000 : STEP), 3 * STEP);
    last = now;
    // Fixed steps, so it runs at one speed on any screen. The sliver forgives rounding.
    let ran = false;
    while (owed >= STEP - 1e-4) { step(); owed -= STEP; ran = true; }
    if (ran) draw();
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
    made.forEach((f) => f());
    [flow.now, flow.next, press.now, press.next, div, ink.now, ink.next, specks.now, specks.next, dots, bloomA, bloomB].forEach(drop);
    gl.deleteVertexArray(vao);
  };
}

/**
 * Medusa — luminous bodies drifting through black water. The water is a real
 * fluid simulation; hundreds of thousands of specks hang in it, and the bright
 * edges are simply where a passing body has pushed them together.
 * WebGL2, no libraries.
 *
 * Fills any positioned box. The cursor stirs the water.
 */
export default function Medusa({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => start(ref.current!), []);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", background: "#010208" }} />;
}
