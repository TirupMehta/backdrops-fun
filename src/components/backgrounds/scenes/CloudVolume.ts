/*
 * A small volumetric cloud engine for one WebGL2 canvas, no libraries.
 * Cloud gathers in soft masses, baked 3D noise carves the billows, and every
 * pixel steps through the result, looking toward the light as it goes.
 */

export type CloudScene = {
  /** Where cloud gathers: centre x, y, z, then radius across and radius up. The frame is 2 units tall. */
  masses: number[][];
  /** GLSL: `vec3 toLight(vec3 p)`, the way to the light, and `vec3 paint(vec3 p,float shade,float open)`, the colour of cloud there. */
  cloud: string;
  /** GLSL: `vec3 sky(vec2 p)`, what lies behind, and `vec3 spill(vec3 c)`, how much a colour glows. */
  sky: string;
};

/** Everything repeats after this many seconds, so a recording loops without a seam. */
const LOOP = 12;
/** The block of space the clouds live in. */
const LOW = [-2.8, -1.7, -2.2], HIGH = [2.8, 1.5, 1];

const HEAD = `#version 300 es
precision highp float;
precision highp sampler3D;
const vec3 LOW=vec3(${LOW.map((v) => v.toFixed(2))}), HIGH=vec3(${HIGH.map((v) => v.toFixed(2))});
const float TAU=6.2831853;
in vec2 vUv; out vec4 color;
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`;
const VERT = `#version 300 es
out vec2 vUv;
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/* Baked once: a tile of rounded billows that repeats in every direction. */
const BILLOWS = `${HEAD}
uniform float uLayer;
vec3 hash3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float cells(vec3 p,float n){
  p*=n; vec3 i=floor(p),f=fract(p); float m=9.;
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 o=vec3(x,y,z), q=o+hash3(mod(i+o,n)+n*7.)-f; m=min(m,dot(q,q)); }
  return 1.-min(1.,sqrt(m));
}
void main(){
  vec3 p=vec3(vUv,uLayer);
  float a=cells(p,3.), b=cells(p+.37,6.), c=cells(p+.71,12.), d=cells(p+.13,24.);
  color=vec4(a*.52+b*.27+c*.14+d*.07,b*.55+c*.30+d*.15,0.,1.);
}`;
/* Baked once: how deep inside the cloud masses each point is. */
const MASS = (count: number) => `${HEAD}
uniform float uLayer; uniform vec4 uAt[${count}]; uniform float uTall[${count}];
void main(){
  vec3 p=mix(LOW,HIGH,vec3(vUv,uLayer)); float sum=0.;
  for(int i=0;i<${count};i++){
    vec3 r=vec3(uAt[i].w,uTall[i],uAt[i].w), q=(p-uAt[i].xyz)/r;
    float l=length(q), d=l*(l-1.)/max(length(q/r),1e-3);
    sum+=exp(-d*11.);                                    // a soft union, so masses run together
  }
  color=vec4(clamp(-log(max(sum,1e-6))/11.,-1.,1.));
}`;

const MARCH = (cloud: string) => `${HEAD}
uniform sampler3D uBillows,uMass;
uniform float uTime,uFrame; uniform vec2 uSpan,uSize,uShift,uHand;
${cloud}
float depthAt(vec3 p){ return textureLod(uMass,(p-LOW)/(HIGH-LOW),0.).x; }
// The billows drift round a slow circle: clouds swell and roll, and come back.
vec3 roll(){ float a=TAU*uTime/${LOOP}.; return vec3(.075*cos(a),.095*sin(a),.06*sin(a+1.)); }
vec3 curl(){ float a=TAU*uTime/${LOOP}.; return vec3(.05*sin(a+2.),-.07*cos(a),.05*cos(a+.6)); }
float thick(vec3 p,float gap,vec3 r,vec3 c,bool fine){
  float s=textureLod(uBillows,p*.56+r+vec3(.13,.41,.27),0.).x;
  float d=-gap+(s-.565)*.80;
  if(fine) d+=(textureLod(uBillows,p*1.93+c,0.).y-.56)*.20+(textureLod(uBillows,p*6.1+c*2.,0.).x-.55)*.05;
  return d;
}
void main(){
  float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame*.61803399);
  vec2 q=((gl_FragCoord.xy+uShift)/uSize*2.-1.)*uSpan;
  vec3 eye=vec3(0.,0.,5.), dir=normalize(vec3(q,-5.)), r=roll(), c=curl();
  float t=(eye.z-HIGH.z)/-dir.z, end=(eye.z-LOW.z)/-dir.z;
  vec3 light=vec3(0.); float left=1.; t+=n*.03;
  for(int i=0;i<80;i++){
    if(t>end||left<.015) break;
    vec3 p=eye+dir*t; float gap=depthAt(p);
    if(gap>.26){ t+=max(.035,(gap-.22)*.95); continue; }   // clear air: stride across it
    float d=thick(p,gap,r,c,true);
    if(d<=0.){ t+=clamp(-d*.42,.016,.09); continue; }
    float step=.024+.006*n, solid=min(1.,d*15.)*34.;
    // How much cloud the light crosses to get here.
    float shade=0., s=.019+.004*n; vec3 way=toLight(p);
    for(int k=0;k<5;k++){ vec3 l=p+way*s; float g=depthAt(l); if(g<.24) shade+=max(0.,min(1.,thick(l,g,r,c,k<1)*8.))*s*.75; s*=1.95; }
    vec3 here=paint(p,shade,smoothstep(.30,-.10,d-.03));      // the last number: how open to the sky
    float a=1.-exp(-solid*step);
    light+=here*a*left; left*=1.-a; t+=step;
  }
  color=vec4(light,1.-left);
}`;

/* Each frame traces a quarter of the pixels, a different quarter each time. The view never moves, so they add up. */
const GATHER = `${HEAD}
uniform sampler2D uNow,uBefore; uniform ivec2 uTurn; uniform float uKeep;
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy); vec4 was=texelFetch(uBefore,at,0);
  color=(at&1)==uTurn?mix(texelFetch(uNow,at>>1,0),was,uKeep):was;
}`;

const SHOW = (sky: string) => `${HEAD}
uniform sampler2D uCloud; uniform float uTime; uniform vec2 uSpan,uHand;
${sky}
void main(){
  vec2 p=(vUv*2.-1.)*uSpan; vec4 k=texture(uCloud,vUv+.5/vec2(textureSize(uCloud,0)));       // between four pixels, which evens out the quarters
  vec3 c=sky(p);
  c=c*(1.-k.a)+k.rgb;
  // Light spilling round the edges.
  vec3 halo=vec3(0.); float turn=hash(gl_FragCoord.xy)*TAU;
  for(int i=0;i<14;i++){ float a=float(i)*2.39996+turn, r=sqrt((float(i)+.5)/14.)*.17; halo+=spill(texture(uCloud,vUv+vec2(cos(a),sin(a))*r*.5/uSpan).rgb); }
  c+=halo/14.;
  vec3 over=max(c-.72,0.); c=min(c,.72)+.27*(1.-exp(-over/.34));
  vec2 v=vUv-.5; c*=1.-.35*dot(v,v);
  c+=(hash(gl_FragCoord.xy+9.)-.5)*.009;
  color=vec4(c,1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };

export default function clouds(canvas: HTMLCanvasElement, { masses, cloud, sky }: CloudScene) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })!;
  // Without half-float targets the dark sky stays.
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
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  /** Fill a 3D texture one slice at a time. */
  function solid(source: string, w: number, h: number, d: number, inner: number, wrap: number, set?: (at: (n: string) => WebGLUniformLocation | null) => void) {
    const { p, at } = program(source), tex = gl.createTexture()!, fbo = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_3D, tex);
    gl.texStorage3D(gl.TEXTURE_3D, 1, inner, w, h, d);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, wrap);
    gl.useProgram(p);
    set?.(at);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, w, h);
    for (let i = 0; i < d; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, i);
      gl.uniform1f(at("uLayer"), (i + 0.5) / d);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.deleteFramebuffer(fbo);
    gl.deleteProgram(p);
    return tex;
  }
  const side = light ? 64 : 96;
  const billows = solid(BILLOWS, side, side, side, gl.RG8, gl.REPEAT);
  const mass = solid(MASS(masses.length), 112, 64, 64, gl.R16F, gl.CLAMP_TO_EDGE, (at) => {
    gl.uniform4fv(at("uAt"), masses.flatMap(([x, y, z, r]) => [x, y, z, r]));
    gl.uniform1fv(at("uTall"), masses.map((m) => m[4]));
  });
  const marchP = program(MARCH(cloud)), gatherP = program(GATHER), showP = program(SHOW(sky));

  function target(w: number, h: number): Target {
    const tex = gl.createTexture()!, fbo = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }
  const drop = (t?: Target) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); } };

  let part: Target | undefined, now: Target | undefined, before: Target | undefined;
  let spanX = 1, spanY = 1, time = 0, frame = 0, handX = 0, handY = 0;

  function common(at: (n: string) => WebGLUniformLocation | null) {
    gl.uniform2f(at("uHand"), handX, handY);
    gl.uniform1f(at("uTime"), time);
    gl.uniform2f(at("uSpan"), spanX, spanY);
  }
  function bind(unit: number, kind: number, tex: WebGLTexture, where: WebGLUniformLocation | null) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, tex);
    gl.uniform1i(where, unit);
  }
  function march(keep: number) {
    if (!part || !now || !before) return;
    frame = (frame + 1) % 1024;
    const turn = [[0, 0], [1, 1], [1, 0], [0, 1]][frame % 4];
    gl.useProgram(marchP.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, part.fbo);
    gl.viewport(0, 0, part.w, part.h);
    common(marchP.at);
    bind(0, gl.TEXTURE_3D, billows, marchP.at("uBillows"));
    bind(1, gl.TEXTURE_3D, mass, marchP.at("uMass"));
    gl.uniform1f(marchP.at("uFrame"), frame);
    gl.uniform2f(marchP.at("uSize"), part.w, part.h);
    gl.uniform2f(marchP.at("uShift"), turn[0] / 2 - 0.25, turn[1] / 2 - 0.25);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    [now, before] = [before, now];
    gl.useProgram(gatherP.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, now.fbo);
    gl.viewport(0, 0, now.w, now.h);
    bind(0, gl.TEXTURE_2D, part.tex, gatherP.at("uNow"));
    bind(1, gl.TEXTURE_2D, before.tex, gatherP.at("uBefore"));
    gl.uniform2i(gatherP.at("uTurn"), turn[0], turn[1]);
    gl.uniform1f(gatherP.at("uKeep"), keep);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function show() {
    if (!now) return;
    gl.useProgram(showP.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    common(showP.at);
    bind(0, gl.TEXTURE_2D, now.tex, showP.at("uCloud"));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize() {
    const cw = Math.max(1, canvas.clientWidth), ch = Math.max(1, canvas.clientHeight), shape = cw / ch, ratio = Math.min(devicePixelRatio, 2, 2200 / cw);
    canvas.width = Math.max(1, Math.round(cw * ratio));
    canvas.height = Math.max(1, Math.round(ch * ratio));
    // Cover the box: the frame is cropped, never stretched.
    spanX = Math.min(16 / 9, shape);
    spanY = Math.min(1, 16 / 9 / shape);
    const k = Math.min(1, (light ? 800 : 1440) / canvas.width);
    const w = Math.max(1, Math.round((canvas.width * k) / 2)), h = Math.max(1, Math.round((canvas.height * k) / 2));
    [part, now, before].forEach(drop);
    part = target(w, h);
    now = target(w * 2, h * 2);
    before = target(w * 2, h * 2);
    // Settle the picture before anyone sees it.
    for (let i = 0; i < 32; i++) march((i >> 2) / ((i >> 2) + 1));
    show();
  }

  const events = new AbortController(), aim = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1;
    aim.x = inside ? x : 0;
    aim.y = inside ? y : 0;
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, shown = false;
  function tick(t: number) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0, ease = 1 - Math.exp(-1.6 * dt);
    last = t;
    time = (time + dt) % LOOP;
    handX += (aim.x - handX) * ease;
    handY += (aim.y - handY) * ease;
    march(0.74);
    show();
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
    [part, now, before].forEach(drop);
    [billows, mass].forEach((t) => gl.deleteTexture(t));
    [marchP, gatherP, showP].forEach(({ p }) => gl.deleteProgram(p));
    gl.deleteVertexArray(vao);
  };
}
