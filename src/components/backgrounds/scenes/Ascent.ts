/**
 * Orbital Ascent, drawn by one WebGL 2 fragment shader at the screen's own
 * resolution. Coordinates are in a 1600 x 900 artboard. Everything repeats
 * exactly every twelve seconds. The pointer scatters sparks around itself.
 */
const LOOP = 12000;
const MAX_WIDTH = 2880;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec3 pointer; // artboard x, y and strength
uniform float turn;   // 0..1 through the loop
out vec4 frag;
const float TAU=6.28318531;

float sat(float x){return clamp(x,0.,1.);}
float bell(float x){return exp(-x*x);}
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
// Repeats every n cells along x, so a scroll of n cells closes the loop.
float ring(vec2 p,float n){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  float a=mod(i.x,n),b=mod(i.x+1.,n);
  return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);
}
const mat2 TWIST=mat2(1.62,1.31,-1.31,1.62);
// Octaves smaller than a pixel fade to their average instead of shimmering.
float fbm(vec2 p,float px){
  float v=0.,a=.5;
  for(int i=0;i<7;i++){
    v+=a*mix(noise(p),.5,smoothstep(.35,1.1,px));
    p=TWIST*p+vec2(19.3,37.1);px*=2.08;a*=.52;
  }
  return v;
}
float clouds(vec2 g,float px){
  float a=turn*TAU;
  vec2 w=vec2(fbm(g*.55+3.1,px*.55),fbm(g*.55+vec2(41.7,9.2),px*.55))-.5;
  float n=fbm(g*vec2(1.,1.15)+w*2.7+.05*vec2(cos(a),sin(a)),px*1.6);
  float cover=fbm(g*.27+vec2(7.7,2.4),px*.3);
  float body=smoothstep(.49,1.02,n+.66*(cover-.5));
  return body*(.55+.95*smoothstep(.3,.72,fbm(g*3.1+w*2.+60.,px*3.1)));
}
vec3 stars(vec2 p,float cell,float rare,float radius,float unit){
  vec2 g=p/cell,i=floor(g);
  float h=hash(i+cell);
  if(h<rare)return vec3(0);
  float k=hash(i+cell+7.3),m=hash(i+cell+19.1);
  vec2 d=(fract(g)-.2-.6*vec2(k,m))*cell;
  float r=max(radius*(.55+.8*k*k),unit*.62);
  float mag=(.16+1.5*pow(m,6.));
  float blink=.72+.28*sin(turn*TAU*(2.+floor(4.*k))+m*40.);
  float q=dot(d,d);
  vec3 tint=k<.55?vec3(.82,.9,1):k<.8?vec3(1):k<.92?vec3(1,.82,.62):vec3(.55,.73,1);
  return tint*mag*blink*(exp(-q/(r*r))+.05*mag*exp(-q/(r*r*22.)));
}
// Half-width of the craft at u units ahead of the engines.
float hull(float u){
  float body=u<72.?5.7+1.1*smoothstep(4.,40.,u):6.8*pow(sat((132.-u)/60.),.72);
  float wing=u<11.?mix(26.,34.,u/11.):34.*pow(sat((121.-u)/110.),1.85);
  return max(body,wing);
}

void main(){
  float unit=1600./size.x; // one pixel, in artboard units
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)*unit;
  float a=turn*TAU;
  vec3 col=vec3(0);

  // Planet: h is the distance inside its edge.
  vec2 c=p-vec2(1850,2020);
  float h=1880.-length(c),theta=atan(c.x,-c.y)+.589;
  float sun=bell(theta*3.5),day=sun*sqrt(sun);
  float disc=smoothstep(-unit*.7,unit*.7,h);
  if(h<unit){
    vec3 s=stars(p,15.,.80,.62,unit)*.5+stars(p+31.,43.,.62,.85,unit)+stars(p+77.,150.,.60,1.25,unit)*1.7;
    float haze=fbm(p*.0042+5.,.01);
    s+=vec3(.012,.017,.03)*smoothstep(.45,.8,haze);
    col+=s*(1.-disc)*(1.-.92*day*exp(h/70.));
  }
  if(h>-unit){
    // Ground distances, so the weather flattens toward the edge as it should.
    float hh=max(h,.4);
    vec2 g=vec2(theta*1880.,sqrt(3760.*hh))/88.;
    float px=unit*max(1.,30.7/sqrt(hh))/88.;
    float n=clouds(g,px);
    float up=clouds(g-vec2(.0,.13),px);
    float relief=clamp(1.+(n-up)*2.6,.3,2.4);
    float fall=exp(-hh/185.);
    float glow=sun*fall;
    vec3 sea=vec3(.012,.042,.085)*(.35+.65*fbm(g*2.3,px*2.3));
    vec3 ground=sea*(.30+3.0*glow);
    ground+=vec3(.52,.70,.84)*n*relief*(1.12*glow+.020*sun);
    // Sunlight glancing off open water near the bright part of the edge.
    ground+=vec3(.45,.66,.85)*(1.-n)*.20*day*bell((hh-34.)/40.);
    col+=ground*disc;
  }
  // Air: a hard bright line on the edge, then blue thinning into space.
  float o=max(-h,0.),i=max(h,0.);
  col+=vec3(.20,.50,1.)*day*(h<0.?.62*exp(-o/36.)+.17*exp(-o/92.):.60*bell(i/50.)+.13*bell(i/110.));
  col+=vec3(.70,.86,1.)*day*(h<0.?1.75*exp(-o/9.5)+.42*exp(-o/24.):1.75*exp(-i/8.)+.46*bell(i/30.));
  col+=vec3(1.,.985,.95)*pow(sun,2.2)*1.5*exp(-abs(h+1.)/2.4);

  // The craft sways a little, climbing on two engines.
  vec2 at=vec2(845.+34.*sin(a),525.-26.*sin(a)+6.*sin(2.*a));
  float lean=-.66+.032*cos(a);
  vec2 ax=vec2(cos(lean),sin(lean)),q=p-at;
  float u=dot(q,ax),v=dot(q,vec2(-ax.y,ax.x));
  float z=-u;
  if(z>-14.&&abs(v)<190.){
    float f=sat(z/765.),zz=max(z,0.);
    float power=smoothstep(0.,1.,sat((1.-f)*1.32))*(1.-.70*f)*smoothstep(-6.,3.,z);
    vec3 hot=mix(vec3(1.,.80,.62),vec3(1.,.25,.10),smoothstep(0.,.62,f));
    for(int s=0;s<2;s++){
      float side=s==0?-1.:1.;
      // Smoke rolls: the plume wanders more the older it is.
      float roll=ring(vec2(zz*.0125-36.*turn,side*3.+9.),36.)-.5;
      float fine=ring(vec2(zz*.04-120.*turn,side*5.+21.),120.)-.5;
      float mid=side*(3.5+24.*f)+f*(30.*roll+9.*fine);
      float w=2.1+13.5*f;
      float d=(v-mid)/w;
      float wisps=ring(vec2(zz*.035-105.*turn,v*.11/(.25+f)+side*13.+50.),105.)*.6
                 +ring(vec2(zz*.09-270.*turn,v*.26/(.25+f)+side*17.+90.),270.)*.4;
      float body=bell(d)*mix(1.,.34+1.32*wisps,smoothstep(.015,.22,f));
      col+=hot*power*(2.5*body+.20*bell(d*.36));
      // White core with shock diamonds just behind the nozzle.
      float core=exp(-zz/95.);
      float diamonds=1.+.55*cos(zz*.42)*exp(-zz/52.);
      col+=vec3(1.,.93,.86)*3.2*core*diamonds*smoothstep(-4.,2.,z)*bell((v-mid)/(1.7+zz*.012));
    }
    col+=vec3(1.,.36,.17)*.12*power*bell(v/(20.+70.*f));
  }
  col+=vec3(1.,.55,.32)*(.55*exp(-dot(vec2(u+4.,v),vec2(u+4.,v))/420.)+.10*exp(-length(vec2(u+4.,v))/46.));

  u/=1.18;v/=1.18;unit/=1.18;
  if(u>-6.&&u<136.&&abs(v)<42.){
    // Seen from a low angle, so the span is foreshortened.
    float y=v/.62,half_=hull(max(u,0.));
    float slope=(hull(max(u,0.)+1.)-hull(max(u,0.)-1.))*.5;
    float edge=(half_-abs(y))*.62/sqrt(1.+slope*slope*.38);
    edge=min(edge,min(u+.5+.12*abs(y),132.-u));
    float solid=smoothstep(-unit*.6,unit*.6,edge);
    float bodyW=u<72.?6.4:6.8*pow(sat((132.-u)/60.),.72);
    float round_=y/max(bodyW,.5);
    float onBody=1.-smoothstep(.9,1.05,abs(round_));
    vec3 skin=vec3(.020,.025,.035)+vec3(.016,.022,.032)*sat(-y/30.+.4);
    skin+=onBody*vec3(.10,.14,.19)*bell((round_+.52)/.34)*smoothstep(-4.,60.,u);
    // Panel seams, spine and elevon lines.
    float seams=bell((abs(y)-17.)/.42)*step(u,33.)+bell((u-15.)/.45)*step(8.,abs(y))+bell((u-47.)/.4)*onBody+bell((u-78.)/.4)*onBody;
    skin*=1.-.62*sat(seams);
    // Two tail fins catching the light along their tops.
    for(int s=0;s<2;s++){
      float fy=(s==0?-1.:1.)*(11.5-.07*u);
      float along=smoothstep(0.,2.,u)*(1.-smoothstep(30.,34.,u));
      skin+=vec3(.27,.36,.47)*along*bell((y-fy)/.8);
      skin*=1.-.6*along*bell((y-fy-2.)/1.3);
    }
    // Canopy glass.
    vec2 e=vec2((u-93.)/9.5,(y+.4)/2.7);
    float glass=1.-smoothstep(.8,1.05,length(e));
    skin=mix(skin,vec3(.018,.035,.06)+vec3(.62,.8,1.)*bell((e.y+.42)/.25)*bell((e.x-.15)/.55),glass);
    // Planet light on the edge facing it, engine light on the tail.
    skin+=vec3(.55,.76,1.)*(y<0.?1.5:.16)*exp(-max(edge,0.)/1.15)*smoothstep(-2.,26.,u);
    skin+=vec3(1.,.42,.20)*.55*exp(-max(u,0.)/6.5)*bell(y/19.);
    for(int s=0;s<2;s++){
      float ny=(s==0?-1.:1.)*4.6;
      skin+=vec3(1.,.86,.72)*1.9*bell((y-ny)/2.4)*exp(-max(u,0.)/2.2);
    }
    col=mix(col,skin,solid);
  }

  // Sparks around the pointer.
  if(pointer.z>.01){
    vec2 m=p-pointer.xy;
    float r=length(m);
    if(r<130.){
      vec2 cell=floor(p/4.6);
      float k=hash(cell+3.),b=.5+.5*sin(a*(6.+floor(6.*k))+k*90.);
      vec2 d=fract(p/4.6)-.5+.5*(vec2(hash(cell+11.),hash(cell+23.))-.5);
      float near=exp(-r*r/4600.);
      col+=pointer.z*near*step(.72,k)*b*b*exp(-dot(d,d)*30.)*(vec3(.30,.38,.5)+1.7*col);
    }
  }

  col=1.-exp(-1.08*col);
  col+=(hash(gl_FragCoord.xy+floor(turn*360.)*vec2(17.,29.))-.5)*(1.6/255.); // keeps the dark gradients from banding
  frag=vec4(col,1);
}`;

export function mountAscent(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return () => {};
  const program = gl.createProgram()!;
  const vertex = `#version 300 es
void main(){vec2 c=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(c*2.-1.,0,1);}`;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return () => {};
  }
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const size = at("size"), pointer = at("pointer"), turn = at("turn");

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const on = { passive: true, signal: controller.signal };
  const mouse = { x: 800, y: 450, strength: 0, goal: 0 };
  let raf = 0, last = 0, elapsed = 0, visible = true;
  let slow = 0, scale = 1;

  function draw() {
    gl!.uniform3f(pointer, mouse.x, mouse.y, mouse.strength);
    gl!.uniform1f(turn, elapsed / LOOP);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  function tick(now: number) {
    const gap = now - last;
    // Below 25 frames a second for a while: draw fewer pixels.
    slow = gap > 40 && gap < 200 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && scale > 0.5) {
      slow = 0;
      scale *= 0.8;
      resize();
    }
    const delta = Math.min(80, Math.max(0, gap));
    last = now;
    elapsed = (elapsed + delta) % LOOP;
    mouse.strength += (mouse.goal - mouse.strength) * (1 - Math.exp(-delta / 120));
    draw();
    raf = requestAnimationFrame(tick);
  }
  /** Runs only while on screen, in a front tab, and allowed to move. */
  function sync() {
    cancelAnimationFrame(raf);
    if (still.matches) return draw();
    if (!visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function resize() {
    const width = Math.round(Math.min(MAX_WIDTH, Math.max(320, Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)))) * scale);
    const height = Math.round((width * 9) / 16);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl!.viewport(0, 0, width, height);
    gl!.uniform2f(size, width, height);
    draw();
  }
  function move(e: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
    mouse.goal = x >= 0 && x <= 1 && y >= 0 && y <= 1 ? 1 : 0;
    if (mouse.goal) Object.assign(mouse, { x: x * 1600, y: y * 900 });
  }
  const leave = () => { mouse.goal = 0; };
  addEventListener("pointermove", move, on);
  addEventListener("pointerdown", move, on);
  addEventListener("pointercancel", leave, on);
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") leave(); }, on);
  addEventListener("blur", leave, on);
  document.documentElement.addEventListener("pointerleave", leave, on);
  document.addEventListener("visibilitychange", sync, on);
  still.addEventListener("change", sync, on);

  const resized = new ResizeObserver(resize);
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  resized.observe(canvas);
  seen.observe(canvas);
  resize();
  sync();
  return () => {
    cancelAnimationFrame(raf);
    controller.abort();
    resized.disconnect();
    seen.disconnect();
    gl.deleteProgram(program);
  };
}
