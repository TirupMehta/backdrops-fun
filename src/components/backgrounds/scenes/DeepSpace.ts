/*
 * A small WebGL2 engine for gas, dust and stars, no libraries.
 * One pass paints the gas from layered noise. A second adds the stars, dims
 * them behind the dust, and spreads the glow.
 */

export type SpaceScene = {
  /** Turn, in radians, and zoom for a wide frame. Tall frames show the scene upright at a zoom of 1. */
  turn: number;
  zoom: number;
  /** What sits in the middle of a wide frame. */
  centre: [number, number];
  /** How strongly the gas rolls. 1 is barely moving. */
  churn: number;
  /** GLSL: `vec4 gas(vec2 p)`, the light at a point and, last, how much dust hides what is behind. The frame is 2 units tall. */
  gas: string;
  /** GLSL: `vec3 stars(vec2 p, vec4 g)`, built from `field()` and `sun()`. */
  stars: string;
};

/** Everything repeats after this many seconds, so a recording loops without a seam. */
const LOOP = 12;

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
const float TAU=6.2831853;
in vec2 vUv; out vec4 color;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;
const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* Four sheets of smooth noise, 32 cells across, that tile. */
const NOISE = `${HEAD}
vec2 way(vec2 i,float s){ float a=TAU*hash(mod(i,32.)+s*41.3+.5); return vec2(cos(a),sin(a)); }
float sheet(vec2 p,float s){
  vec2 i=floor(p), f=fract(p), u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.7*mix(mix(dot(way(i,s),f),dot(way(i+vec2(1,0),s),f-vec2(1,0)),u.x),mix(dot(way(i+vec2(0,1),s),f-vec2(0,1)),dot(way(i+vec2(1,1),s),f-vec2(1,1)),u.x),u.y);
}
void main(){ vec2 p=vUv*32.; color=vec4(sheet(p,1.),sheet(p,2.),sheet(p,3.),sheet(p,4.)); }`;

const VIEW = `
uniform vec2 uSpan,uCentre,uDrift; uniform vec3 uTurn; uniform float uTime;
vec2 place(vec2 q,float depth){ q*=uTurn.z; return mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x)*q+uCentre+uDrift*depth; }
`;

const GAS = ({ gas, churn }: SpaceScene) => `${HEAD}${VIEW}
uniform sampler2D uNoise;
const mat2 STEP=mat2(1.62,1.18,-1.18,1.62);
vec4 n4(vec2 p){ return texture(uNoise,p/32.); }
// Each layer of noise circles at its own pace, so the gas churns and still loops.
vec2 roam(float k,float r){ float a=TAU*uTime/${LOOP}.+k*2.4; return vec2(cos(a),sin(a))*r*${churn.toFixed(2)}; }
float fbm(vec2 p,int layers){ float s=0.,a=.5; for(int i=0;i<layers;i++){ s+=a*n4(p+roam(float(i),.05+.03*float(i))).x; p=STEP*p+7.3; a*=.52; } return s; }
// Thin bright threads.
float wisps(vec2 p,int layers){ float s=0.,a=.5; for(int i=0;i<layers;i++){ float n=1.-abs(n4(p+roam(float(i)+3.,.05+.03*float(i))).y*2.-1.)*2.2; s+=a*max(0.,n)*max(0.,n); p=STEP*p+3.1; a*=.54; } return s; }
vec2 bend(vec2 p,float size,float much){ vec4 n=n4(p*size+roam(1.,.05)), m=n4(p*size*2.7+5.+roam(2.,.07)), k=n4(p*size*7.1+9.+roam(4.,.09)); return p+much*((n.zw-.5)*2.+(m.zw-.5)*.9+(k.zw-.5)*.38); }
float blob(vec2 p,vec2 at,vec2 size){ vec2 q=(p-at)/size; return exp(-dot(q,q)); }
${gas}
void main(){ vec2 q=(vUv*2.-1.)*uSpan; color=gas(place(q,1.)); }`;

const SHOW = (stars: string) => `${HEAD}${VIEW}
uniform sampler2D uGas; uniform float uPixel; uniform vec2 uHand;
vec2 at;                                                   // this pixel, before any turning
// A scatter of stars: the size of a cell, the share that hold one, and a star's radius in pixels.
vec3 field(float depth,float cell,float odds,float size,float seed){
  vec2 p=(at+uDrift*depth)/cell+seed*17.; vec2 i=floor(p), f=fract(p); float h=hash(i+seed); if(h>odds) return vec3(0.);
  float b=hash(i+seed+31.7), k=hash(i+seed+71.3), r=size*(.65+.7*b)*max(uPixel,.0009);
  vec2 o=.22+.56*vec2(hash(i+seed+11.1),hash(i+seed+53.9));
  float d=length(f-o)*cell, wink=1.-.55*k*(.5+.5*sin(TAU*(uTime/${LOOP}.*(1.+floor(k*5.))+b*7.)));
  vec3 tint=mix(vec3(.62,.72,1.),mix(vec3(1.),vec3(1.,.80,.58),smoothstep(.75,1.,k)),smoothstep(.15,.6,k));
  float near=1.+1.4*exp(-dot(at-uHand,at-uHand)*9.);        // stars brighten round the cursor
  return tint*(.18+1.1*b*b*b)*wink*near*(exp(-d*d/(r*r))+.05*exp(-d/(r*2.6))*step(2.,size)*smoothstep(.22,.1,d/cell));
}
// The same scatter, flying slowly past. Two sets take turns, each fading out before it starts over.
vec3 fly(float depth,float cell,float odds,float size,float seed){
  vec2 here=at; vec3 c=vec3(0.);
  for(int k=0;k<2;k++){ float go=fract(uTime/${LOOP}.+.5*float(k)), s=sin(go*TAU*.5); at=here/mix(.72,1.75,go); c+=field(depth,cell,odds,size,seed+7.*float(k))*s*s; }
  at=here; return c;
}
// A shooting star: when it starts, in seconds, and the line it takes.
vec3 streak(float when,vec2 from,vec2 along){
  float go=(uTime-when)/.9; if(go<0.||go>1.) return vec3(0.);
  vec2 way=normalize(along), q=at-from-along*go; float back=-dot(q,way), off=abs(dot(q,vec2(-way.y,way.x))), tail=.42*sin(go*TAU*.5);
  float body=step(0.,back)*pow(max(0.,1.-back/max(tail,.001)),2.)*exp(-off*off/(uPixel*uPixel*2.2));
  return vec3(.85,.90,1.)*(body*1.5+1.6*exp(-dot(q,q)/(uPixel*uPixel*7.)))*sin(go*TAU*.5);
}
// One named star with a glow and fine spikes.
vec3 sun(vec2 p,vec2 where,vec3 tint,float size,float phase){
  vec2 q=(p-where)*mat2(uTurn.x,-uTurn.y,uTurn.y,uTurn.x); float d=length(q)/size, wink=.88+.12*sin(TAU*(uTime/${LOOP}.*2.+phase));
  float spike=exp(-abs(q.x)/size*9.)*exp(-abs(q.y)/size*1.1)+exp(-abs(q.y)/size*9.)*exp(-abs(q.x)/size*1.1);
  return (vec3(1.6)*exp(-d*d*22.)+tint*(.9*exp(-d*3.4)+.10*exp(-d*.9)+.35*spike))*wink;
}
${stars}
void main(){
  at=(vUv*2.-1.)*uSpan; vec4 g=texture(uGas,vUv); vec3 glow=vec3(0.);
  for(int i=2;i<6;i++) glow+=textureLod(uGas,vUv+(hash(gl_FragCoord.xy+float(i))-.5)*exp2(float(i))/vec2(textureSize(uGas,0)),float(i)).rgb*.25;
  vec3 c=g.rgb+max(vec3(0.),glow-.28)*.45+stars(place(at,1.),g);
  c=1.-exp(-c*1.35); vec2 v=vUv-.5; c*=1.-.55*dot(v,v);
  color=vec4(c+(hash(gl_FragCoord.xy+.5)-.5)*.012,1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

export default function deepSpace(canvas: HTMLCanvasElement, scene: SpaceScene) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })!;
  // Without half-float targets the plain dark ground stays.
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
  function fill(to: Target | null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
    gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!to) return;
    gl.bindTexture(gl.TEXTURE_2D, to.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0);
  const noise = target(1024, 1024, gl.REPEAT), noiseP = program(NOISE);
  gl.useProgram(noiseP.p);
  fill(noise);
  gl.deleteProgram(noiseP.p);
  const gasP = program(GAS(scene)), showP = program(SHOW(scene.stars));
  let gas: Target | undefined, spanX = 1, spanY = 1, wide = 1, time = 0, handX = 0, handY = 0, near = 0;

  function common({ p, at }: ReturnType<typeof program>, from: Target) {
    const a = scene.turn * wide, sway = (2 * Math.PI * time) / LOOP;
    gl.useProgram(p);
    gl.bindTexture(gl.TEXTURE_2D, from.tex);
    gl.uniform1f(at("uTime"), time);
    gl.uniform2f(at("uSpan"), spanX, spanY);
    gl.uniform3f(at("uTurn"), Math.cos(a), Math.sin(a), 1 + (scene.zoom - 1) * wide);
    gl.uniform2f(at("uCentre"), scene.centre[0] * wide, scene.centre[1] * wide);
    // A slow sway, plus the cursor. Nearer layers move further, which gives the depth.
    gl.uniform2f(at("uDrift"), 0.012 * Math.cos(sway) + handX * near * 0.035, 0.009 * Math.sin(sway) + handY * near * 0.035);
  }
  function draw() {
    if (!gas) return;
    common(gasP, noise);
    fill(gas);
    common(showP, gas);
    gl.uniform1f(showP.at("uPixel"), (2 * spanY) / canvas.height);
    gl.uniform2f(showP.at("uHand"), near > 0.01 ? handX * spanX : 9, near > 0.01 ? handY * spanY : 9);
    fill(null);
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), shape = w / h, ratio = Math.min(devicePixelRatio, 2, 2400 / w);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    // Upright on a tall frame, turned to fill a wide one.
    const k = Math.max(0, Math.min(1, (shape - 0.7) / 0.7));
    wide = k * k * (3 - 2 * k);
    const cover = Math.min(1, 1.9 / shape);
    spanX = shape * cover;
    spanY = cover;
    const s = Math.min(1, (light ? 800 : 1280) / Math.max(canvas.width, canvas.height));
    drop(gas);
    gas = target(Math.max(1, Math.round(canvas.width * s)), Math.max(1, Math.round(canvas.height * s)), gl.CLAMP_TO_EDGE);
    draw();
  }

  const events = new AbortController(), aim = { x: 0, y: 0, on: 0 };
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    aim.on = Math.abs(x) <= 1 && Math.abs(y) <= 1 ? 1 : 0;
    if (!aim.on) return;
    if (near < 0.02) [handX, handY] = [x, y];
    aim.x = x;
    aim.y = y;
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, shown = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-3 * dt);
    last = now;
    time = (time + dt) % LOOP;
    handX += (aim.x - handX) * ease;
    handY += (aim.y - handY) * ease;
    near += (aim.on - near) * ease;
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
    [noise, gas].forEach(drop);
    [gasP, showP].forEach(({ p }) => gl.deleteProgram(p));
    gl.deleteVertexArray(vao);
  };
}
