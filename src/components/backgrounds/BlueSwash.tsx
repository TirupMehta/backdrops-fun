"use client";

import { useEffect, useRef } from "react";

/**
 * Blue Swash — a night beach seen from straight above, where the surf glows the
 * way it does when the water is full of dinoflagellates. The plankton only light
 * up when the water is shaken, so the glow is made from shear: waves breaking,
 * the thin rim of each swash, and your cursor dragging through it. Each flash
 * fades in a fraction of a second and leaves a slower afterglow behind.
 *
 * WebGL2, no libraries. Holds a still frame under prefers-reduced-motion and
 * stops when the canvas is off screen or the tab is hidden.
 */

const ASP = 16 / 9;
const DT = 1 / 60;
const FLOW_W = 320,
  FLOW_H = 180;
const GLOW_W = 960,
  GLOW_H = 540;
const PRESSURE_STEPS = 14;

const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* Everything that knows where the water is lives here, so the flow, the glow and
   the picture all agree on one shoreline and one set of waves. Units are screen
   heights; x runs 0..16/9, y runs 0..1 upward. */
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
const float ASP=${ASP.toFixed(7)};
uniform float uT;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return .5*noise(p)+.27*noise(p*2.03+7.)+.15*noise(p*4.1+3.)+.08*noise(p*8.2+1.); }

const vec2 N=vec2(-.5,.8660254);   // across the beach, toward the sea
const vec2 TT=vec2(.8660254,.5);   // along the beach
const float LAM=.22, PER=3.5;      // wavelength, seconds between crests
float shoreA(vec2 p){ return dot(p-vec2(.95,.22),TT); }
// Distance out to sea from the mean waterline. The line wanders a little, as a real one does.
float shoreQ(vec2 p){ vec2 d=p-vec2(.95,.22); float a=dot(d,TT);
  return dot(d,N)+.07*(noise(vec2(a*1.9,3.1))-.5)+.03*(noise(vec2(a*6.3,8.7))-.5); }
// Where in its cycle the water is. The swell lengthens and shortens along the beach and over time,
// crests bow and kink, and the timing wanders, so no two waves arrive alike.
float phase(float a,float q,float t){
  float w=1.+.3*(noise(vec2(a*.9,t*.06))-.5);
  return q/(LAM*w)+t/PER+.9*noise(vec2(a*2.3,q*1.1-t*.05))+.3*noise(vec2(a*6.1+3.,q*2.6-t*.09))+.2*sin(t*.31+a*1.3);
}
// Every wave has its own strength, chosen by which one it is.
float strength(float ph){ return clamp(.15+1.7*noise(vec2(ph*.8,7.3)),.35,1.4); }
// Where the water reaches. Each crest throws it up the sand, then it slides back.
float waterline(float a,float t){
  float ph=phase(a,.1,t)-.9-.2*noise(vec2(a*6.1+3.,.26-t*.09)), g=fract(ph);   // the shore line is smoother than the crests
  float s=smoothstep(0.,.3,g)*exp(-2.2*g)*(1.-smoothstep(.6,1.,g))*strength(ph);
  return .012+.1*s*(.7+.3*noise(vec2(a*4.+t*.05,2.)));
}
float surf(float q){ return smoothstep(.09,.17,q)*(1.-smoothstep(.34,.6,q)); }
`;

const FLOW_STEP = `${HEAD}
in vec2 vUv; out vec4 color;
uniform sampler2D uV; uniform float uDt; uniform vec4 uHand; uniform float uOn;
void main(){
  vec2 p=vec2(vUv.x*ASP,vUv.y);
  vec2 v=texture(uV,vUv-texture(uV,vUv).xy*uDt/vec2(ASP,1.)).xy;
  v*=exp(-1.1*uDt);
  float q=shoreQ(p), a=shoreA(p);
  // Each breaking crest shoves the water toward the sand.
  float ph=phase(a,q,uT), fr=fract(ph);
  float crest=smoothstep(.5,.93,fr)*(1.-smoothstep(.93,.99,fr));
  v+=-N*.55*crest*strength(ph)*surf(q)*uDt;
  // Slow eddies, so still water is never quite still.
  float e=.03;
  vec2 c=vec2(fbm(p*3.+vec2(0,e)+uT*.03)-fbm(p*3.-vec2(0,e)+uT*.03),-(fbm(p*3.+vec2(e,0)+uT*.03)-fbm(p*3.-vec2(e,0)+uT*.03)))/(2.*e);
  v+=c*.05*uDt;
  // The cursor takes the water with it.
  vec2 d=p-uHand.xy;
  v=mix(v,uHand.zw,exp(-dot(d,d)/.0024)*min(1.,7.*uDt)*uOn);
  // No flow on dry sand.
  v*=smoothstep(waterline(a,uT)-.004,waterline(a,uT)+.012,q);
  color=vec4(clamp(v,-3.,3.),0.,1.);
}`;

const DIVERGENCE = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 color; uniform sampler2D uV;
void main(){ vec2 s=1./vec2(${FLOW_W}.,${FLOW_H}.);
  float L=texture(uV,vUv-vec2(s.x,0)).x,R=texture(uV,vUv+vec2(s.x,0)).x,B=texture(uV,vUv-vec2(0,s.y)).y,T=texture(uV,vUv+vec2(0,s.y)).y;
  color=vec4(.5*(R-L+T-B),0.,0.,1.); }`;

const PRESSURE = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 color; uniform sampler2D uP,uD;
void main(){ vec2 s=1./vec2(${FLOW_W}.,${FLOW_H}.);
  float L=texture(uP,vUv-vec2(s.x,0)).x,R=texture(uP,vUv+vec2(s.x,0)).x,B=texture(uP,vUv-vec2(0,s.y)).x,T=texture(uP,vUv+vec2(0,s.y)).x;
  color=vec4((L+R+B+T-texture(uD,vUv).x)*.25,0.,0.,1.); }`;

const PROJECT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 color; uniform sampler2D uV,uP;
void main(){ vec2 s=1./vec2(${FLOW_W}.,${FLOW_H}.);
  float L=texture(uP,vUv-vec2(s.x,0)).x,R=texture(uP,vUv+vec2(s.x,0)).x,B=texture(uP,vUv-vec2(0,s.y)).x,T=texture(uP,vUv+vec2(0,s.y)).x;
  color=vec4(texture(uV,vUv).xy-.5*vec2(R-L,T-B),0.,1.); }`;

/* r is the flash, g the afterglow it leaves. Both ride the flow. New light is
   written only on single texels picked at random, so what you see is plankton
   going off one by one, not a smooth paint. */
const GLOW = `${HEAD}
in vec2 vUv; out vec4 color;
uniform sampler2D uG,uV; uniform float uDt,uSpeed; uniform vec4 uSeg; uniform float uOn;
void main(){
  vec2 p=vec2(vUv.x*ASP,vUv.y);
  vec2 v=texture(uV,vUv).xy;
  vec2 cell=floor(vUv*vec2(${GLOW_W}.,${GLOW_H}.));
  // Carry the light back along the flow to the nearest texel, with a random nudge so slow
  // water still moves it. Linear sampling would smear every speck into fog.
  vec2 jit=vec2(hash(cell+uT),hash(cell.yx-uT))-.5;
  vec2 src=floor(cell-v*uDt/vec2(ASP,1.)*vec2(${GLOW_W}.,${GLOW_H}.)+.5+jit);
  vec2 g=texelFetch(uG,ivec2(clamp(src,vec2(0),vec2(${GLOW_W - 1}.,${GLOW_H - 1}.))),0).xy;
  g.x*=exp(-uDt/.2);
  g.y*=exp(-uDt/1.4);
  float q=shoreQ(p), a=shoreA(p), qw=waterline(a,uT);
  float wet=smoothstep(qw-.002,qw+.004,q);
  float h=hash(cell+floor(uT*24.)*vec2(.37,.71)), h2=hash(cell.yx*1.7+floor(uT*24.)*.13);
  float e=0.;
  // The surf: the breaking line lights up in patches, brighter where it is steeper.
  float ph=phase(a,q,uT), fr=fract(ph), wv=strength(ph);
  float crest=smoothstep(.8,.95,fr)*(1.-smoothstep(.95,.995,fr));
  float spot=smoothstep(.32,.72,fbm(vec2(a*3.2+uT*.04,q*2.5)));
  e=max(e,crest*wv*surf(q)*spot*step(.55,h)*(.6+.8*h2));
  // Behind the crest the bore runs in as foam, churning, with plankton going off all through it.
  float foam=smoothstep(.3,.93,fr)*(1.-smoothstep(.93,.99,fr));
  float turb=smoothstep(.38,.72,fbm(vec2(a*16.,q*16.+uT*.7)));
  e=max(e,foam*wv*surf(q)*(.25+.75*spot)*turb*step(.8,h)*(.3+.6*h2));
  // The rim of the swash, where the water is moving fastest over the sand.
  float dq=(waterline(a,uT)-waterline(a,uT-.12))/.12;
  float rim=exp(-pow((q-qw)/.007,2.))*smoothstep(.02,.25,abs(dq));
  e=max(e,rim*step(.55,h)*(.5+.6*h2)*(.4+.6*noise(vec2(a*20.,uT*.5))));
  // Shaken water: wherever the flow shears, plankton fire.
  vec2 s=1./vec2(${FLOW_W}.,${FLOW_H}.);
  vec2 vl=texture(uV,vUv-vec2(s.x,0)).xy,vr=texture(uV,vUv+vec2(s.x,0)).xy,vb=texture(uV,vUv-vec2(0,s.y)).xy,vt=texture(uV,vUv+vec2(0,s.y)).xy;
  float shear=length(vec4(vr-vl,vt-vb))/(2.*s.y);
  e=max(e,smoothstep(3.,11.,shear)*step(.7,h)*(.4+.6*h2));
  // The cursor, swept from where it was to where it is, so a fast pass leaves no gaps.
  vec2 ab=uSeg.zw-uSeg.xy; float L2=dot(ab,ab);
  float tt=L2>1e-9?clamp(dot(p-uSeg.xy,ab)/L2,0.,1.):0.;
  float d=length(p-(uSeg.xy+ab*tt));
  float hand=exp(-pow(d/.026,2.))*clamp(uSpeed*2.,0.,1.)*uOn;
  e=max(e*.6,hand*step(.26,h)*(.5+.4*h2));
  e*=wet;
  g=max(g*wet,vec2(e,e*.55));
  color=vec4(g,0.,1.);
}`;

const RAMP = `
// Electric blue at the edge of each flash, going cyan and then nearly white at its heart.
vec3 ramp(vec2 g){ float L=g.x*1.25+g.y*.5;
  return vec3(.02,.26,1.)*L*1.5+vec3(.05,.58,1.)*L*L*1.2+vec3(.5,.92,1.)*L*L*L*1.3; }
`;

const BRIGHT = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 color; uniform sampler2D uG;
${RAMP}
void main(){ vec2 s=1./vec2(${GLOW_W}.,${GLOW_H}.)*1.5; vec3 c=vec3(0);
  for(int i=-1;i<=1;i+=2) for(int j=-1;j<=1;j+=2) c+=ramp(texture(uG,vUv+vec2(i,j)*s).xy);
  color=vec4(c*.25,1.); }`;

const BLUR = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; out vec4 color; uniform sampler2D uS; uniform vec2 uDir;
void main(){ vec3 c=texture(uS,vUv).rgb*.2270;
  c+=(texture(uS,vUv+uDir*1.3846).rgb+texture(uS,vUv-uDir*1.3846).rgb)*.3162;
  c+=(texture(uS,vUv+uDir*3.2308).rgb+texture(uS,vUv-uDir*3.2308).rgb)*.0703;
  color=vec4(c,1.); }`;

const SHOW = `${HEAD}
in vec2 vUv; out vec4 color; uniform sampler2D uG,uB1,uB2;
${RAMP}
// Sand, from above: pale warm grey with real grain. Fine speckle at pixel scale, a coarser mottling,
// wind ripples that fork and fade, dark mineral grains, quartz flecks, and a ragged line of weed and
// shell where the highest wave stopped. Seen through shallow water it is the same sand, only wetter.
vec3 sandAt(vec2 p,float q,float a,float qw){
  float g1=hash(floor(p*760.)), g2=hash(floor(p*250.)+11.);
  float mottle=fbm(p*vec2(46.,38.)+3.);
  float warp=fbm(p*5.+2.)*10.;
  float rip=smoothstep(.35,.95,.5+.5*sin(a*62.+warp+3.*fbm(p*vec2(9.,2.)))) * smoothstep(.3,.7,fbm(p*vec2(6.,3.)+9.));
  float dune=fbm(p*vec2(2.4,3.6)+4.);
  vec3 dry=vec3(.150,.135,.125)*(.55+.55*mottle+.4*(g1-.5)+.2*(g2-.5)+.35*dune);
  dry*=1.-.28*rip;
  dry+=vec3(.05,.045,.04)*rip*smoothstep(.4,.9,fbm(p*vec2(30.,8.)));
  dry*=.8+.45*smoothstep(0.,-.6,q);
  dry=mix(dry,vec3(.015,.014,.016),step(.988,g1)*.9);
  dry+=vec3(.16,.17,.2)*step(.9975,hash(floor(p*760.)+5.));
  float dampness=smoothstep(-.28,.015,q);
  vec3 damp=vec3(.040,.040,.050)*(.7+.6*mottle+.3*(g1-.5));
  float sheen=smoothstep(-.12,.03,q)*(.45+.55*fbm(p*vec2(5.,9.)+uT*.02));
  vec3 sand=mix(dry,damp,dampness)+vec3(.035,.06,.11)*sheen;
  float wr=exp(-pow((q+.13+.05*(noise(vec2(a*9.,5.))-.5))/.02,2.))*smoothstep(.5,.75,fbm(vec2(a*55.,q*60.)));
  return mix(sand,vec3(.012,.013,.012),wr*.85);
}
// Height of the water surface: a long swell and a sharper crest on every wave, lifted out of the
// flat shallows. Its slope is what the light catches.
float seaH(vec2 p){
  float q=shoreQ(p), a=shoreA(p);
  float ph=phase(a,q,uT), fr=fract(ph);
  float crest=smoothstep(.5,.93,fr)*(1.-smoothstep(.93,.99,fr));
  return (.2*sin(6.2832*ph)+crest*strength(ph))*smoothstep(.0,.25,q-waterline(a,uT));
}
void main(){
  vec2 p=vec2(vUv.x*ASP,vUv.y);
  float q=shoreQ(p), a=shoreA(p), qw=waterline(a,uT);
  float depth=q-qw;                                // how far past the water's edge, 0 at the edge
  float water=smoothstep(-.0015,.0015,depth);
  // Open sea under a sky with no moon: black-blue, a little less black far out.
  float far=clamp(q/1.2,0.,1.);
  vec3 sea=mix(vec3(.0045,.0125,.027),vec3(.0015,.0045,.012),far);
  sea+=(fbm(p*vec2(7.,9.)+vec2(uT*.04,0.))-.4)*.0045*vec3(.4,.8,1.);
  // The surface has a shape. Light from the upper left lifts the faces that lean toward it and
  // leaves the others in shade, and a faint sky glints off the steep ones.
  float e=.004, h0=seaH(p);
  vec2 sl=vec2(seaH(p+vec2(e,0.))-h0,seaH(p+vec2(0.,e))-h0)/e*.05;
  vec3 nrm=normalize(vec3(-sl,1.));
  vec3 L=normalize(vec3(-.55,.5,.65));
  float lit=dot(nrm,L)-L.z;
  float glint=pow(max(dot(reflect(-L,nrm),vec3(0.,0.,1.)),0.),26.);
  float dm=smoothstep(0.,.3,depth);                 // 0 in the thin sheet at the edge, 1 once it is deep
  // The thin sheet is clear: the wet sand shows through, bent a little by the ripples on top and
  // darkened and tinted blue by the water above it. Deeper out the sand fades and the sea takes over.
  vec2 bend=(vec2(fbm(p*vec2(34.,46.)+uT*.12),fbm(p*vec2(46.,34.)-uT*.1))-.5)*.014*(1.-dm);
  vec3 bed=sandAt(p+bend,min(q,qw-.02),a,qw);
  float absorb=1.-exp(-depth/.07);
  bed*=mix(vec3(.85,.9,.95),vec3(.18,.32,.5),absorb);
  vec3 sheet=mix(bed,sea,smoothstep(.02,.26,depth));
  sheet+=vec3(.012,.03,.055)*(1.-dm)*(.5+.5*fbm(p*vec2(20.,26.)-uT*.15));   // sky in the film of water
  vec3 sw=sheet+(vec3(.012,.03,.06)*lit*(.35+dm)+vec3(.05,.08,.12)*glint*dm)*(.4+.6*smoothstep(.0,.12,depth));
  // Sand above the water: damper and darker the nearer the edge, with a dark seam where it meets the
  // water, because wet sand drinks the light.
  vec3 sand=sandAt(p,q,a,qw);
  float near=exp(-max(qw-q,0.)/.045);
  sand*=1.-.45*near;
  sand+=vec3(.012,.026,.05)*exp(-max(qw-q,0.)/.012)*(.5+.5*fbm(vec2(a*30.,q*12.)));   // the last glint of wet
  // Lace: foam left in loops on the sand and drawn out into threads on the water, thinning with depth.
  float lace=smoothstep(.5,.72,fbm(vec2(a*48.,q*48.)+vec2(0.,uT*.1)))*(1.-smoothstep(.0,.075,abs(depth)));
  vec3 foam=vec3(.06,.08,.11)*lace*(.5+.5*fbm(vec2(a*170.,q*170.)));
  // The rim: a thin bright meniscus where the sheet ends, thick enough to catch the light.
  float rim=exp(-pow((depth-.003)/.005,2.))*(.25+.75*smoothstep(.3,.8,fbm(vec2(a*38.,uT*.2))));
  vec3 col=mix(sand,sw,water);
  col+=foam+vec3(.07,.1,.14)*rim;
  vec2 g=texture(uG,vUv).xy;
  col+=ramp(g)*(.5+.5*water);
  col+=texture(uB1,vUv).rgb*.4+texture(uB2,vUv).rgb*.55;
  col=1.-exp(-col*1.25);
  col*=1.-.4*pow(length(vUv-.5)*1.25,2.2);
  col+=(hash(vUv*1600.+uT)-.5)/200.;
  color=vec4(col,1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

export default function BlueSwash({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => mount(ref.current!), []);
  return (
    <canvas
      ref={ref}
      className={className}
      width={1600}
      height={900}
      style={{ width: "100%", height: "auto", display: "block", background: "#01040a", touchAction: "pan-y" }}
      role="img"
      aria-label="A night beach from above with surf that glows electric blue where the water is disturbed, and where the cursor drags through it."
    />
  );
}

function mount(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return;

  const programs = new Map<string, { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }>();
  function program(src: string) {
    let e = programs.get(src);
    if (e) return e;
    const compile = (type: number, s: string) => {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, s);
      gl!.compileShader(sh);
      if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) console.error(gl!.getShaderInfoLog(sh));
      return sh;
    };
    const p = gl!.createProgram()!;
    gl!.attachShader(p, compile(gl!.VERTEX_SHADER, VERT));
    gl!.attachShader(p, compile(gl!.FRAGMENT_SHADER, src));
    gl!.linkProgram(p);
    e = { p, u: new Map() };
    programs.set(src, e);
    return e;
  }
  const made: Target[] = [];
  function target(w: number, h: number): Target {
    const tex = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA16F, w, h, 0, gl!.RGBA, gl!.HALF_FLOAT, null);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    const fbo = gl!.createFramebuffer()!;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
    gl!.clearColor(0, 0, 0, 1);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    const r = { tex, fbo, w, h };
    made.push(r);
    return r;
  }
  const pair = (w: number, h: number) => {
    const s = { a: target(w, h), b: target(w, h), swap() { [s.a, s.b] = [s.b, s.a]; } };
    return s; // read s.a, write s.b, then swap
  };

  const vel = pair(FLOW_W, FLOW_H),
    pres = pair(FLOW_W, FLOW_H),
    div = target(FLOW_W, FLOW_H),
    glow = pair(GLOW_W, GLOW_H),
    b1a = target(480, 270),
    b1b = target(480, 270),
    b2a = target(160, 90),
    b2b = target(160, 90);

  let t = 0;
  type U = Record<string, number | number[]>;
  function run(src: string, out: Target | null, tex: Record<string, Target>, u: U = {}) {
    const g = gl!;
    const pr = program(src);
    g.useProgram(pr.p);
    g.bindFramebuffer(g.FRAMEBUFFER, out ? out.fbo : null);
    g.viewport(0, 0, out ? out.w : canvas.width, out ? out.h : canvas.height);
    const loc = (n: string) => {
      if (!pr.u.has(n)) pr.u.set(n, g.getUniformLocation(pr.p, n));
      return pr.u.get(n)!;
    };
    let unit = 0;
    for (const n in tex) {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, tex[n].tex);
      g.uniform1i(loc(n), unit++);
    }
    const all: U = { uT: t, ...u };
    for (const n in all) {
      const v = all[n],
        l = loc(n);
      if (l === null) continue;
      if (typeof v === "number") g.uniform1f(l, v);
      else if (v.length === 2) g.uniform2fv(l, v);
      else g.uniform4fv(l, v);
    }
    g.drawArrays(g.TRIANGLES, 0, 3);
  }

  // The cursor, in world units. It eases toward the pointer so a jumpy mouse still draws a smooth sweep.
  const target0 = { x: 0, y: 0, on: false };
  const hand = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, on: 0, seen: -9 };
  function move(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    target0.x = ((e.clientX - b.left) / b.width) * ASP;
    target0.y = 1 - (e.clientY - b.top) / b.height;
    if (!target0.on) {
      hand.x = hand.px = target0.x;
      hand.y = hand.py = target0.y;
      target0.on = true;
    }
    hand.seen = t;
  }
  function leave() {
    target0.on = false;
  }
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerleave", leave);

  function step(withHand: boolean) {
    hand.px = hand.x;
    hand.py = hand.y;
    if (withHand && target0.on) {
      hand.x += (target0.x - hand.x) * 0.55;
      hand.y += (target0.y - hand.y) * 0.55;
    }
    const k = 0.35;
    hand.vx += ((hand.x - hand.px) / DT - hand.vx) * k;
    hand.vy += ((hand.y - hand.py) / DT - hand.vy) * k;
    const sp = Math.hypot(hand.vx, hand.vy);
    const cap = sp > 3 ? 3 / sp : 1;
    const on = withHand && target0.on && t - hand.seen < 0.12 ? 1 : 0;
    hand.on = on;
    const vx = hand.vx * cap,
      vy = hand.vy * cap;

    run(FLOW_STEP, vel.b, { uV: vel.a }, { uDt: DT, uHand: [hand.x, hand.y, vx, vy], uOn: on });
    vel.swap();
    run(DIVERGENCE, div, { uV: vel.a });
    for (let i = 0; i < PRESSURE_STEPS; i++) {
      run(PRESSURE, pres.b, { uP: pres.a, uD: div });
      pres.swap();
    }
    run(PROJECT, vel.b, { uV: vel.a, uP: pres.a });
    vel.swap();
    run(GLOW, glow.b, { uG: glow.a, uV: vel.a }, { uDt: DT, uSpeed: Math.min(3, sp * cap), uSeg: [hand.px, hand.py, hand.x, hand.y], uOn: on });
    glow.swap();
    t += DT;
  }

  function draw() {
    run(BRIGHT, b1a, { uG: glow.a });
    run(BLUR, b1b, { uS: b1a }, { uDir: [1 / 480, 0] });
    run(BLUR, b1a, { uS: b1b }, { uDir: [0, 1 / 270] });
    run(BLUR, b2a, { uS: b1a }, { uDir: [1 / 160, 0] });
    run(BLUR, b2b, { uS: b2a }, { uDir: [0, 1 / 90] });
    run(BLUR, b2a, { uS: b2b }, { uDir: [2 / 160, 0] });
    run(BLUR, b2b, { uS: b2a }, { uDir: [0, 2 / 90] });
    run(SHOW, null, { uG: glow.a, uB1: b1a, uB2: b2b });
  }

  const media = matchMedia("(prefers-reduced-motion: reduce)");
  let id = 0,
    last = 0,
    acc = 0,
    onScreen = false,
    lost = false;
  function loop(ms: number) {
    acc += Math.min(0.1, (ms - last) / 1000);
    last = ms;
    let n = 0;
    while (acc >= DT && n++ < 3) {
      step(true);
      acc -= DT;
    }
    if (n >= 3) acc = 0;
    draw();
    id = requestAnimationFrame(loop);
  }
  let primed = false;
  function sync() {
    cancelAnimationFrame(id);
    if (lost) return;
    if (media.matches) {
      if (!primed) {
        for (let i = 0; i < 60 * 9; i++) step(false);
        primed = true;
      }
      draw();
    } else if (onScreen && !document.hidden) {
      last = performance.now();
      acc = 0;
      id = requestAnimationFrame(loop);
    }
  }
  const io = new IntersectionObserver(
    ([e]) => {
      onScreen = e.isIntersecting;
      sync();
    },
    { rootMargin: "100% 0px" },
  );
  io.observe(canvas);
  media.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    cancelAnimationFrame(id);
  };
  canvas.addEventListener("webglcontextlost", onLost);
  return () => {
    cancelAnimationFrame(id);
    io.disconnect();
    media.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("webglcontextlost", onLost);
    // Not loseContext(): StrictMode remounts onto this same canvas and would find it dead.
    for (const { p } of programs.values()) gl.deleteProgram(p);
    for (const r of made) {
      gl.deleteTexture(r.tex);
      gl.deleteFramebuffer(r.fbo);
    }
  };
}
