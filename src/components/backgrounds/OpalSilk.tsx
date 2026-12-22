"use client";

import { useEffect, useRef } from "react";

const vertex = `#version 300 es
precision highp float;
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}
`;
const fragment = `#version 300 es
precision highp float;
float bell(float x){return exp(-x*x);}
float band(float d,float chroma,float width,float shift){
 float s=d/width;
 return bell(s+shift*chroma)+.24*bell(.38*s+shift*chroma*.78)+.10*bell(.15*s);
}
float shade(float x,float y,float t,float shift){
 float a=x+.044*sin(5.*y+2.*x+.57*sin(t))+.024*sin(9.*y+3.5*x+.75*cos(t))+.006*sin(19.*y-4.*x+sin(t));
 float b=y+.086*cos(3.8*x+2.7*y+.58*sin(t))+.05*sin(8.*x-3.*y+.52*cos(t));
 a+=.014*sin(12.*b+6.*a+sin(7.*a+t))+.004*cos(32.*b-11.*a+.4*sin(t));
 b+=.027*cos(9.*a+7.*b+.6*cos(t));
 float light=.5+.5*sin(10.*a-6.*b+1.7*cos(4.*a)+t);
 float core=.5+.5*sin(8.*b+3.*a+2.*sin(5.*a-t));
 float s=sin(11.4*a-1.45*b+1.3*sin(4.*a+2.*b+.4*cos(t))+.47*cos(11.*b+a+.5*sin(t)));
 float q=sin(5.*a+1.5*b+.8*sin(7.*a+2.4*b)+.15*sin(9.*b+t));
 float fold=(a-.56)*(a-.56)*13.+(b-.77)*(b-.77)*1.28-.24+.055*sin(12.*b+4.*a+.6*sin(t));
 float body=.125+.087*cos(5.*a+1.6*b)+.08*cos(3.3*b-3.4*a)+.029*shift+.09*bell(q*1.75)+.07*bell(s*2.);
 float edge=band(s-.4,1.65-1.54*core,.088+.058*light,shift);
 float flash=band(q+.07,1.45*light,.045+.06*core,-shift);
 float caustic=band(fold,.9+.62*cos(6.*b+t),.029,shift);
 return .052+body*.89+edge*(.052+.75*light*light*light)+flash*(.04+.71*core*core*core)+caustic*(.1+.45*light)+.075*band(q-.46,1.65,.22,shift);
}
uniform vec2 size;
uniform float t,grain,scale;
uniform vec4 hand;
out vec4 color;
float noise(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size;
 vec2 stretch=vec2(size.x/size.y,1.);
 vec2 d=(uv-hand.xy)*stretch;
 d.y+=.32*d.x;
 float weight=exp(-dot(d*d,vec2(11.,19.)))*(.64+.36*cos(12.*d.x+6.*d.y));
 vec2 edge=smoothstep(vec2(0.),vec2(.12),min(uv,1.-uv));
 vec2 p=(uv-.5)*stretch-hand.zw*weight*edge.x*edge.y;
 p=p*scale+vec2(.888889,.5);
 vec3 rgb=vec3(shade(p.x,p.y,t,-1.),shade(p.x,p.y,t,0.),shade(p.x,p.y,t,1.));
 float n=noise(gl_FragCoord.xy)+noise(gl_FragCoord.yx+91.)-1.;
 color=vec4(rgb+n*grain,1.);
}
`;

function start(canvas: HTMLCanvasElement) {
  const speed = 1, scale = 1, grain = 0.17, strength = 1;
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  function compile(type: number, source: string) {
    const g = gl!, shader = g.createShader(type)!;
    g.shaderSource(shader, source);
    g.compileShader(shader);
    if (!g.getShaderParameter(shader, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(shader) || "Shader failed");
    g.attachShader(program, shader);
    g.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, vertex);
  compile(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || "Link failed");
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform("t"), size = uniform("size"), hand = uniform("hand");
  gl.uniform1f(uniform("grain"), Math.max(0, grain));
  gl.uniform1f(uniform("scale"), Math.max(0.1, scale));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let x = 0.5, y = 0.5, tx = x, ty = y, ax = x, ay = y, dx = 0, dy = 0, drag = false;
  let t = 0, last = performance.now(), raf = 0;
  const events = new AbortController(), options = { signal: events.signal };
  function pointer(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    tx = (e.clientX - b.left) / b.width;
    ty = (e.clientY - b.top) / b.height;
    if (e.type === "pointerenter" && !drag) {
      x = tx;
      y = ty;
    }
    if (e.type === "pointerdown") {
      canvas.setPointerCapture(e.pointerId);
      drag = true;
      ax = tx;
      ay = ty;
    }
  }
  canvas.addEventListener("pointerenter", pointer, options);
  canvas.addEventListener("pointermove", pointer, options);
  canvas.addEventListener("pointerdown", pointer, options);
  canvas.addEventListener("lostpointercapture", () => { drag = false; }, options);
  const resize = new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2, 3840 / Math.max(1, canvas.clientWidth));
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
  });
  resize.observe(canvas);
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) * 0.001), e = 1 - Math.exp(-10 * dt);
    last = now;
    if (!motion.matches) t = (t + (dt * speed * Math.PI) / 6) % (2 * Math.PI);
    const pull = (v: number) => 0.074 * Math.tanh(v * 8) * strength;
    dx += (pull(drag ? tx - ax : tx - x) - dx) * e;
    dy += (pull(drag ? ty - ay : ty - y) - dy) * e;
    x += (tx - x) * e;
    y += (ty - y) * e;
    gl.uniform1f(time, t);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform4f(hand, x, y, dx, dy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    resize.disconnect();
    events.abort();
    gl.deleteProgram(program);
  };
}

/**
 * Opal Silk — dark fabric with fine photographic grain and diffracted
 * highlights along its folds, computed entirely in a WebGL2 fragment shader.
 * Dragging bends the weave locally, with a damped release.
 */
export default function OpalSilk({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => start(ref.current!), []);
  return (
    <canvas
      ref={ref}
      className={className}
      aria-hidden="true"
      style={{ width: "100%", aspectRatio: "16 / 9", display: "block", touchAction: "none", background: "#161920" }}
    />
  );
}
