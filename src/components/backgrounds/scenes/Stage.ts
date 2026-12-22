/**
 * A small WebGL2 stage: it sizes the canvas, keeps time, eases the cursor and
 * rests when nobody is looking. A scene brings its shaders and draws one frame.
 */

export type Frame = {
  /** Seconds into the loop. */
  time: number;
  /** Half the width and height of the frame, where a full 16:9 frame is 16/9 by 1. Other shapes are cropped, never stretched. */
  span: [number, number];
  /** The cursor in the same units, y up, and how present it is, 0 to 1. */
  hand: [number, number, number];
  /** Canvas size in pixels. */
  width: number;
  height: number;
};
type Value = number | number[] | WebGLTexture;
export type Pass = { use: (values?: Record<string, Value>) => void };
export type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number };
export type Tools = {
  gl: WebGL2RenderingContext;
  /** True on a small screen, where a scene should do less. */
  light: boolean;
  /** A shader program. Without a vertex shader it covers the whole frame. */
  pass: (fragment: string, vertex?: string) => Pass;
  target: (w: number, h: number, wrap?: number) => Target;
  /** A frame-sized target, at most `most` pixels wide. It is remade when the canvas changes size. */
  picture: (most: number) => () => Target;
  /** Points drawing at a target, or at the canvas. */
  into: (to: Target | null, clear?: boolean) => void;
  /** Covers the frame with the pass in use. */
  cover: () => void;
  /** Smaller copies of a target, for soft glows. */
  soften: (t: Target) => void;
};
export type Scene = { loop: number; build: (tools: Tools) => (frame: Frame) => void };

const HEAD = "#version 300 es\nprecision highp float;\nprecision highp int;\n";
const COVER = "out vec2 vUv; void main(){ vUv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(vUv*2.-1.,0.,1.); }";

export default function stage(canvas: HTMLCanvasElement, scene: Scene) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" })!;
  // Without half-float targets the plain ground color stays.
  if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;

  const programs: WebGLProgram[] = [], targets = new Set<Target>(), pictures: { most: number; now?: Target }[] = [];
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  function pass(fragment: string, vertex = COVER): Pass {
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, HEAD + source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) || "Shader failed");
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || "Link failed");
    programs.push(p);
    const known = new Map<string, WebGLUniformLocation | null>();
    const at = (n: string) => known.get(n) ?? (known.set(n, gl.getUniformLocation(p, n)), known.get(n)!);
    return {
      use(values = {}) {
        gl.useProgram(p);
        let unit = 0;
        for (const [n, v] of Object.entries(values)) {
          if (typeof v === "number") gl.uniform1f(at(n), v);
          else if (!Array.isArray(v)) {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, v);
            gl.uniform1i(at(n), unit++);
          } else if (v.length === 2) gl.uniform2fv(at(n), v);
          else gl.uniform3fv(at(n), v);
        }
      },
    };
  }
  function target(w: number, h: number, wrap: number = gl.CLAMP_TO_EDGE): Target {
    const tex = gl.createTexture()!, fbo = gl.createFramebuffer()!, made = { tex, fbo, w, h };
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    targets.add(made);
    return made;
  }
  const drop = (t: Target) => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); targets.delete(t); };

  const paint = scene.build({
    gl, pass, target,
    light: canvas.clientWidth < 640,
    picture(most) {
      const slot: { most: number; now?: Target } = { most };
      pictures.push(slot);
      return () => slot.now!;
    },
    into(to, clear) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
      gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
      if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    },
    cover: () => gl.drawArrays(gl.TRIANGLES, 0, 3),
    soften(t) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
  });

  let span: [number, number] = [16 / 9, 1], time = 0, ready = false;
  const hand: [number, number, number] = [0, 0, 0], aim: [number, number, number] = [0, 0, 0];
  const draw = () => { if (ready) paint({ time, span, hand, width: canvas.width, height: canvas.height }); };

  function resize() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight), shape = w / h, ratio = Math.min(devicePixelRatio, 2, 2200 / w);
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    span = [Math.min(16 / 9, shape), Math.min(1, 16 / 9 / shape)];
    for (const slot of pictures) {
      if (slot.now) drop(slot.now);
      const k = Math.min(1, slot.most / canvas.width);
      slot.now = target(Math.max(1, Math.round(canvas.width * k)), Math.max(1, Math.round(canvas.height * k)));
    }
    ready = true;
    draw();
  }

  const events = new AbortController();
  window.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = 1 - ((e.clientY - b.top) / b.height) * 2;
    aim[2] = Math.abs(x) <= 1 && Math.abs(y) <= 1 ? 1 : 0;
    if (!aim[2]) return;
    aim[0] = x * span[0];
    aim[1] = y * span[1];
    // It arrives where the cursor is, instead of sliding in from the middle.
    if (hand[2] < 0.02) [hand[0], hand[1]] = aim;
  }, { signal: events.signal, passive: true });

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let raf = 0, last = 0, shown = false;
  function tick(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0, ease = 1 - Math.exp(-3.2 * dt);
    last = now;
    time = (time + dt) % scene.loop;
    for (let i = 0; i < 3; i++) hand[i] += (aim[i] - hand[i]) * ease;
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
    [...targets].forEach(drop);
    programs.forEach((p) => gl.deleteProgram(p));
    gl.deleteVertexArray(vao);
  };
}
