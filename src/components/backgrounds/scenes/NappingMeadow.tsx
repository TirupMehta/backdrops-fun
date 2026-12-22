/* eslint-disable prefer-const -- ported from her own library, kept as written */
"use client";
/**
 * "Taking a nap" 404 — a painted canvas meadow with a sleeping cat, her own
 * component, brought over as written.
 *
 * Only change from the original: the page is positioned `absolute` rather than
 * `fixed`, so it fills whatever box it is given instead of the whole viewport.
 */
import { useEffect, useRef } from "react";

type Track = "music" | "purr";
type Tool = Track | "motion";

/** Use as a standalone error page, or import into your router's not-found view. */
export default function NappingMeadow() {
  const ref = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof mountMeadow> | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const page = mountMeadow(ref.current);
    engine.current = page;
    return () => {
      page.destroy();
      engine.current = null;
    };
  }, []);
  return (
    <main className="nap404">
      <style>{css}</style>
      <canvas ref={ref} aria-hidden="true" />
    </main>
  );
}
const css = `
.nap404{--paper:#fff9e4;position:absolute;isolation:isolate;inset:0;overflow:hidden;background:#355d31;color:var(--paper);font:16px/1.25 "Helvetica Neue",Arial,sans-serif}
.nap404 *{box-sizing:border-box}
.nap404 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.nap404 .nap-copy{position:absolute;left:50%;top:29%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;white-space:nowrap;text-align:center}
.nap404 h1{padding:0;margin:0;color:inherit;line-height:0;font-size:inherit}
.nap404 .nap-number{display:block;width:min(62vw,42vh,500px);height:auto;filter:drop-shadow(0 3px 10px #17341a27)}
.nap404 p{margin:clamp(8px,1.6vh,22px) 0 clamp(16px,2.9vh,39px);color:inherit;font:400 clamp(20px,min(5.6vw,3.7vh),41px)/1.2 Georgia,"Times New Roman",serif;letter-spacing:-.045em;text-shadow:0 1px 8px #18391f61}
.nap404 a,.nap404 button{display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none;border-radius:999px;transition:transform .22s,background .22s,color .22s;touch-action:manipulation}
.nap404 a{gap:10px;padding:0 23px;height:clamp(44px,5.8vh,56px);font-size:clamp(14px,1.08vw,17px);font-weight:600;letter-spacing:-.026em;background:var(--paper);color:#203d26;box-shadow:0 2px 8px #04230f18}
.nap404 a svg{transition:transform .25s}
.nap404 a:hover{background:white;transform:translateY(-2px)}
.nap404 a:hover svg{transform:translateX(-3px)}
.nap404 .nap-tools{position:absolute;right:max(env(safe-area-inset-right),clamp(16px,3vw,46px));top:max(calc(env(safe-area-inset-top) + 12px),clamp(16px,3.7vh,38px));display:flex;gap:8px}
.nap404 button{width:42px;height:42px;background:#082f2378;color:var(--paper);border:1px solid #fff9e454;padding:0;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.nap404 button[aria-pressed=true]:not([data-tool=motion]){color:#244228;background:var(--paper)}
.nap404 button:hover{transform:translateY(-2px);background:#153825c9}
.nap404 button svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.75}
.nap404 [aria-pressed=false] .nap-pause,.nap404 [aria-pressed=true] .nap-play{display:none}
.nap404 small{position:absolute;right:24px;top:90px;background:#17391c;padding:8px}
.nap404 :focus-visible{outline:3px solid white;outline-offset:4px}
@media(max-aspect-ratio:11/10){
 .nap404 button{width:39px;height:39px}
}
@media(max-height:510px){
 .nap404 .nap-number{width:min(56vw,34vh)}
 .nap404 p{font-size:clamp(16px,4.7vh,21px);margin:5px 0 10px}
 .nap404 a{height:38px;padding:0 17px;font-size:13px}
 .nap404 .nap-tools{top:10px;right:12px}
 .nap404 button{width:34px;height:34px}
}
@media(max-height:590px) and (max-aspect-ratio: 3/2){
 .nap404 .nap-tools{top:8px;right:10px;gap:4px}
 .nap404 .nap-copy{top:31%}
 .nap404 .nap-tools button{width:32px;height:32px}
 .nap404 .nap-number{width:min(53vw,32vh)}
}
@media(prefers-reduced-motion:reduce){.nap404 a,.nap404 button,.nap404 a svg{transition:none}}
`;
function mountMeadow(canvas: HTMLCanvasElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let run = !reduced.matches,
    frame = 0,
    time = 0,
    last = performance.now(),
    lastDraw = -1,
    disposed = false;
  let draw: ReturnType<typeof makeMeadow> | undefined;
  const pointer = { x: -1, y: -1, force: 0 };
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  function layout() {
    if (disposed) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const w = H * min(4, max(0.32, width / height));
    const q = min(1.55, 2176 / w, ((devicePixelRatio || 1) * height) / H);
    draw = makeMeadow(canvas, w, q, pointer);
    draw(time);
  }
  function tick(now: number) {
    if (disposed || document.hidden || !run) return;
    const dt = max(0, (now - last) / 1000);
    time = (time + dt) % 48;
    last = now;
    pointer.force *= Math.exp(-dt * 2.65);
    const index = Math.floor(time * 30);
    if (index !== lastDraw) {
      draw?.(time);
      lastDraw = index;
    }
    frame = requestAnimationFrame(tick);
  }
  function start() {
    cancelAnimationFrame(frame);
    last = performance.now();
    if (run && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function wind(e: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - box.left) / box.width;
    pointer.y = (e.clientY - box.top) / box.height;
    pointer.force = 1;
  }
  const observer = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const box = canvas.getBoundingClientRect();
      if (abs(canvas.width / canvas.height - box.width / box.height) > 0.002 || !draw) layout();
    }, 110);
  });
  observer.observe(canvas);
  canvas.addEventListener("pointermove", wind);
  canvas.addEventListener("pointerdown", wind);
  const enabled = { purr: false, music: false };
  const buffers: Partial<Record<Track, AudioBuffer>> = {};
  const sources: Partial<Record<Track, AudioBufferSourceNode>> = {};
  let ac: AudioContext | undefined;
  function stop(part: Track) {
    const source = sources[part];
    if (!source) return;
    source.stop();
    source.disconnect();
    delete sources[part];
  }
  function play(part: Track) {
    stop(part);
    if (!ac || !enabled[part] || document.hidden || disposed) return;
    if (!buffers[part]) {
      const data = part === "music" ? score() : napAudio();
      const buffer = ac.createBuffer(2, data[0].length, sampleRate);
      data.forEach((channel, i) => buffer.getChannelData(i).set(channel));
      buffers[part] = buffer;
    }
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    source.buffer = buffers[part]!;
    source.loop = true;
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(part === "music" ? 0.81 : 0.58, ac.currentTime + 0.15);
    source.connect(gain);
    gain.connect(ac.destination);
    source.onended = () => gain.disconnect();
    source.start(0, part === "purr" ? time % period : 0);
    sources[part] = source;
  }
  function visibility() {
    start();
    if (!ac) return;
    if (document.hidden) {
      void ac.suspend().catch(() => {});
    } else if (enabled.purr || enabled.music) {
      void ac.resume().catch(() => {});
      play("purr");
      if (enabled.music && !sources.music) play("music");
    }
  }
  document.addEventListener("visibilitychange", visibility);
  layout();
  start();
  return {
    moving: () => run,
    set(tool: Tool, on: boolean) {
      if (tool === "motion") {
        run = on;
        start();
        play("purr");
        return true;
      }
      try {
        if (on) {
          ac ??= new AudioContext();
          void ac.resume().catch(() => {});
        }
        enabled[tool] = on;
        play(tool);
        if (!enabled.music && !enabled.purr) void ac?.suspend().catch(() => {});
        return true;
      } catch {
        enabled[tool] = false;
        return false;
      }
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(resizeTimer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("pointermove", wind);
      canvas.removeEventListener("pointerdown", wind);
      stop("music");
      stop("purr");
      if (ac) void ac.close();
    },
  };
}
// Extend the field to fill the viewport. The cat has its own 640 x 1004 drawing space.
const H = 1004,
  period = 12;
const { sin, cos, PI, max, min, abs, pow } = Math;
const tau = PI * 2;
function makeMeadow(
  canvas: HTMLCanvasElement,
  W: number,
  quality: number,
  pointer: { x: number; y: number; force: number },
) {
  const scale = quality;

  const catX = W * 0.5;
  const catY = H * 0.709;
  const catSize = min(1.235, W / 586);
  function placeCat() {
    c.save();
    c.translate(catX, catY);
    c.scale(catSize, catSize);
    c.translate(-347, -616);
  }
  const init = (el: HTMLCanvasElement) => {
    el.width = Math.round(W * scale);
    el.height = Math.round(H * scale);
    const c = el.getContext("2d")!;
    c.scale(el.width / W, el.height / H);
    c.lineJoin = "round";
    c.lineCap = "round";
    return c;
  };
  const layer = () => init(document.createElement("canvas"));
  const output = init(canvas),
    grass = layer(),
    grain = layer();
  let c = grass;
  let seed = 52037;
  function rand(a = 0, b = 1) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return a + ((b - a) * seed) / 4294967296;
  }
  const pick = <T,>(items: T[]) => items[Math.floor(rand(0, items.length))];
  function ellipse(x: number, y: number, w: number, h: number, color: string, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, tau);
    c.fill();
  }
  function stroke(x: number, y: number, x2: number, y2: number, color: string, w = 1) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  function path(d: string, color: string | CanvasGradient, outline?: string, width = 1) {
    const p = new Path2D(d);
    c.fillStyle = color;
    c.fill(p);
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function ink(d: string, color: string, width = 1) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  }
  function gradient(y: number, h: number, colors: string[]) {
    let g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function blade(x: number, y: number, h: number, dx: number, w: number) {
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x + dx * 0.28 - w * 0.6, y - h * 0.78, x + dx, y - h);
    c.quadraticCurveTo(x + dx * 0.39 + w * 0.5, y - h * 0.73, x + w, y);
  }
  function flower(x: number, y: number, s: number, col: string) {
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5 + 0.31;
      ellipse(x + s * 2 * cos(a), y + s * 1.46 * sin(a), s * 1.85, s * 1.07, col, a);
    }
    ellipse(x, y, s * 1.3, s, "#edb82f");
  }
  // Underpainting with broad broken brush marks; blades in separate depth groups.
  c.fillStyle = gradient(0, H, [
    "#6eb467",
    "#acd86a",
    "#97c952",
    "#85be46",
    "#72b53e",
    "#68ac3c",
    "#60a73a",
    "#52953c",
    "#3f863b",
    "#36733c",
  ]);
  c.fillRect(0, 0, W, H);
  const deep = ["#133f35", "#205431", "#255a31", "#1b4a32", "#336132"];
  const mid = ["#255f33", "#448631", "#558f2e", "#407f2e", "#236337", "#609b36"];
  const lite = ["#b2dc66", "#b7db6c", "#91cc55", "#95d754", "#acd066", "#75b542"];
  const colors = [...mid, ...lite];
  for (let i = 0; i < W * 23; i++) {
    const x = rand(-35, W + 35),
      y = rand(-12, H + 35),
      a = rand(-0.24, 0.43),
      w = rand(1, 19);
    c.globalAlpha = rand(0.022, 0.12);
    ellipse(x, y, w, w * rand(0.13, 0.54), pick(colors), a);
  }
  for (let i = 0; i < W * 21; i++) {
    const x = rand(0, W),
      y = rand(0, H);
    c.globalAlpha = rand(0.06, 0.32);
    const l = rand(0.3, 4.1);
    stroke(x, y, x + rand(-l, l), y - l * 0.62, pick(colors), rand(0.7, 2.2));
  }
  c.globalAlpha = 1;
  // Ridges of turf curve across the slope, becoming softer in the distance.
  const ridges = [
    [10, 0.021, 19],
    [65, 0.045, 12],
    [116, 0.094, 9],
    [189, 0.125, 15],
    [240, 0.163, 16],
    [324, 0.155, 27],
    [377, 0.157, 12],
    [435, 0.14, 32],
    [537, 0.113, 21],
    [615, 0.125, 21],
    [730, 0.165, 22],
    [785, 0.151, 31],
    [888, 0.126, 38],
    [954, 0.122, 45],
  ];
  function tuft(x: number, y: number, h: number, shade: number, live: boolean) {
    const angle = rand(-0.73, 0.52),
      n = Math.floor(rand(5, 14));
    for (let i = 0; i < n; i++) {
      const offset = rand(-0.68, 0.68),
        b = h * rand(0.49, 1.38) * (1 - abs(offset) * 0.33);
      const col = pick(rand() < shade ? (rand() < 0.18 ? deep : mid) : lite);
      const px = x + offset * h * 0.74,
        py = y + rand(-3, 3),
        dx = b * (angle + offset + rand(-0.25, 0.31) + 0.3),
        w = rand(0.55, 1.36) * (1 + b / 45);
      if (!live || rand() < 0.54) {
        c.fillStyle = col;
        c.beginPath();
        blade(px, py, b, dx, w);
        c.fill();
      }
    }
  }
  for (const [baseline, slope, h] of ridges) {
    for (let j = 0; j < W * 0.17; j++) {
      const x = rand(-22, W + 24),
        y = baseline + (x - W * 0.5) * slope * 0.61 + 5 * sin(x * 0.026 + baseline) + rand(-6, 7);
      const strength = 0.5 + 0.24 * sin(x * 0.021 + baseline) + 0.26 * sin(x * 0.046 + 2 * baseline);
      if (strength < 0.16) continue;
      c.globalAlpha = rand(0.08, 0.32) * strength;
      ellipse(x, y, rand(10, 41), rand(3, 11), pick(mid), slope);
      c.globalAlpha = rand(0.28, 0.91) * (0.42 + 0.58 * strength);
      tuft(x, y + rand(-4, 7), h * rand(0.39, 1.19) * (0.56 + 0.54 * strength), 0.87, true);
    }
  }
  for (let i = 0; i < W * 1.18; i++) {
    const x = rand(-8, W + 15),
      y = rand(15, 1025);
    c.globalAlpha = rand(0.22, 0.7);
    tuft(x, y, rand(2, 5.8) * (1 + y / 1400), 0.66, false);
  }
  for (const [x, y, h] of [
    [26, 585, 40],
    [574, 487, 21],
    [504, 825, 48],
    [551, 858, 39],
    [41, 835, 32],
    [5, 981, 62],
    [237, 730, 17],
    [612, 949, 51],
    [390, 963, 36],
    [145, 493, 31],
    [192, 432, 20],
    [34, 277, 16],
    [587, 686, 22],
  ]) {
    for (let i = 0; i < 10; i++) {
      c.globalAlpha = rand(0.48, 0.99);
      tuft(x + rand(-31, 31), y + rand(-4, 14), h * rand(0.41, 1.13), i < 6 ? 0.9 : 0.26, true);
    }
  }
  c.globalAlpha = 1;
  for (let i = 0; i < W * 0.122; i++) {
    let x = rand(2, W - 2),
      y = rand(70, H - 12);
    for (let j = 0; j < 4; j++) {
      let u = x + rand(-13, 13),
        v = y + rand(-5, 5);
      ellipse(
        u,
        v,
        rand(0.52, 1.94),
        rand(0.5, 1.25),
        pick(["#fff9c59f", "#fdd343a4", "#b9ebfe80", "#e7fe907f"]),
      );
    }
  }
  for (let [x, y, s] of [
    [507, 595, 1.9],
    [525, 582, 0.86],
    [32, 835, 1.7],
    [10, 838, 1.2],
    [388, 923, 1.34],
    [349, 950, 0.77],
    [144, 643, 0.8],
    [574, 477, 0.98],
    [189, 780, 1.03],
    [334, 840, 1.2],
    [149, 390, 0.73],
    [478, 861, 0.72],
    [115, 988, 1.42],
    [361, 476, 0.6],
    [357, 480, 0.6],
    [294, 486, 0.68],
    [175, 205, 0.51],
    [501, 917, 1.1],
  ]) {
    stroke(x, y, x - 2, y + s * 6, "#507e30", 1.1);
    flower(x, y, s, pick(["#fffad5", "#fffced", "#c7ebff"]));
  }
  // Fixed paper grain keeps the painting tactile without flicker.
  let data = grain.createImageData(grain.canvas.width, grain.canvas.height);
  for (let i = 0; i < data.data.length; i += 4) {
    let v = rand();
    data.data[i] = data.data[i + 1] = data.data[i + 2] = v < 0.5 ? 0 : 255;
    data.data[i + 3] = Math.abs(v - 0.5) * 21;
  }
  grain.putImageData(data, 0, 0);
  // Several depths of swaying grass share cached, hand-painted tufts. Roots stay planted as the tips bend.
  const sprites: HTMLCanvasElement[] = [];
  type Clump = { x: number; y: number; h: number; slant: number; index: number; phase: number };
  const clumps: Clump[] = [];
  for (let i = 0; i < 96; i++) {
    const patch = document.createElement("canvas");
    patch.width = 48;
    patch.height = 60;
    const brush = patch.getContext("2d")!;
    brush.scale(0.375, 0.375);
    sprites.push(patch);
    const gx = 64,
      gy = 141;
    const set =
      i < 32
        ? ["#1f592e", "#327431", "#4f8d36", "#3a792e"]
        : i < 64
          ? ["#6fa838", "#9bcc45", "#bbde70", "#8fc54f"]
          : ["#1a5d31", "#317832", "#7eb146", "#57973b"];
    for (let j = 0; j < 13; j++) {
      const u = rand(-1, 1),
        x = gx + u * 21,
        y = gy + rand(-5, 5),
        h = rand(42, 114) * (1 - 0.37 * abs(u)),
        w = rand(2, 5);
      const tip = gx + u * 48 + rand(-12, 12);
      brush.beginPath();
      brush.moveTo(x - w, y);
      brush.quadraticCurveTo(x - w * 0.6, y - h * 0.73, tip, y - h);
      brush.quadraticCurveTo(x + w, y - h * 0.67, x + w, y);
      brush.fillStyle = pick(set);
      brush.globalAlpha = rand(0.67, 1);
      brush.fill();
    }
  }
  function addGrass(x: number, y: number, h: number, shade: number) {
    let index = Math.floor(rand(0, 32)) + (shade === 2 ? 64 : shade === 1 ? 32 : 0);
    clumps.push({ x, y, h, index, slant: rand(-0.56, 0.21), phase: rand(-0.75, 0.75) });
  }
  for (const [baseline, slope, h] of ridges) {
    for (let x = -24; x < W + 26; x += rand(9, 25)) {
      const y = baseline + x * slope + 5 * sin(x * 0.026 + baseline) + rand(-7, 8);
      const size = h * rand(0.4, 1.54) * (0.68 + 0.31 * sin(x * 0.028 + baseline));
      addGrass(x, y, size, rand() < 0.27 ? 1 : 2);
    }
  }
  // Taller blades and daisies catch the light near the edge of the clearing.
  const blooms: { x: number; y: number; h: number; scale: number; col: string }[] = [];
  for (let i = 0; i < W * 0.052; i++) {
    const x = rand(0, W),
      y = rand(148, H + 18),
      r = rand(13, 42);
    for (let j = 0; j < 7; j++) {
      const u = x + rand(-r, r),
        v = y + rand(-8, 9);
      addGrass(u, v, rand(13, 43) * (0.49 + (0.83 * v) / H), j < 3 ? 0 : 1);
      if (j < 2)
        blooms.push({
          x: u,
          y: v,
          h: rand(13, 35),
          scale: rand(0.52, 1.37),
          col: pick(["#fffad2", "#fffce4", "#ffd969", "#fcf4c4"]),
        });
    }
  }
  for (let x = -50; x < W + 50; x += rand(4, 10)) {
    const y = H - 20 + rand(-12, 71) + 22 * sin(0.019 * x);
    addGrass(x, y, rand(40, 123) * (1 + 0.28 * cos(x * 0.039)), rand() < 0.09 ? 1 : 2);
  }
  clumps.sort((a, b) => a.y - b.y);
  function breeze(a: number) {
    const px = pointer.x * W,
      py = pointer.y * H;
    function lean(x: number, y: number, ph: number) {
      const q = 3 * a - 0.0125 * x + 0.0084 * y;
      const pulse = pow(0.5 + 0.5 * sin(2 * a - x * 0.0076 - y * 0.004), 4);
      const dx = x - px,
        dy = y - py;
      const touch =
        pointer.force > 0.003 && abs(dx) < 176 && abs(dy) < 176
          ? (Math.exp(-(dx * dx + dy * dy) / 8700) * pointer.force * dx) / 28
          : 0;
      return 0.25 + 0.3 * sin(q + ph * 0.4) + 0.49 * pulse + 0.085 * sin(a * 6 - x * 0.021 + ph) + touch;
    }
    const kx = canvas.width / W,
      ky = canvas.height / H;
    c.save();
    for (const b of clumps) {
      const bend = lean(b.x, b.y, b.phase) + b.slant;
      const h = b.h / (1 + 0.23 * bend * bend);
      if (h < 3) continue;
      c.globalAlpha = b.y > 935 ? 0.91 : 0.4 + b.y * 0.00029;
      c.setTransform(kx, 0, -bend * kx, ky, b.x * kx, b.y * ky);
      c.drawImage(sprites[b.index], -b.h * 0.59, -h * 1.27, b.h * 1.18, h * 1.44);
    }
    c.restore();
    for (const b of blooms) {
      const bend = lean(b.x, b.y, 0) * 0.62;
      const u = b.x + bend * b.h,
        v = b.y - b.h / (1 + 0.18 * bend * bend);
      c.strokeStyle = "#537f24";
      c.lineWidth = 1.35;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.quadraticCurveTo(b.x, b.y - b.h * 0.47, u, v);
      c.stroke();
      flower(u, v, b.scale, b.col);
    }
  }
  // An articulated tail: fixed-length links bend progressively from the base.
  // The tip curls late, so the tabby markings travel with the fur.
  function tail(a: number, shadow: boolean) {
    const n = 45;
    let x = 406,
      y = 654;
    const points = [{ x, y }];
    const flick = pow(0.5 + 0.5 * cos(2 * a - 1), 7) * sin(5 * a - 0.9);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const theta =
        0.73 -
        0.24 * u -
        1.77 * u * u * u +
        0.17 * sin(2 * a - u * 3.3) +
        0.19 * u * cos(3 * a - u * 3) +
        0.89 * flick * u * u;
      x += 4.51 * cos(theta);
      y += 4.51 * sin(theta);
      points.push({ x, y });
    }
    const width = (i: number) => 24 - (7 * i) / n + 1.6 * sin(i * 1.2);
    for (let i = 0; i < n; i++) {
      const p = points[i],
        q = points[i + 1];
      stroke(p.x, p.y, q.x, q.y, shadow ? "#193f20" : "#432b24", width(i) + 2);
    }
    if (shadow) return;
    for (let i = 0; i < n; i++) {
      const p = points[i],
        q = points[i + 1],
        ring = i % 8 >= 4 || i > 39;
      const color = ring ? "#513326" : "#977052";
      stroke(p.x, p.y - 1, q.x, q.y - 1, color, width(i) - 1);
      stroke(p.x - 1, p.y - 6, q.x + 1, q.y - 5, ring ? "#714832" : "#b18864", width(i) * 0.37);
      if (i % 3 === 0) stroke(p.x, p.y + 5, q.x + 3, q.y + 7, ring ? "#3d2822" : "#78533e", 3);
    }
  }
  // Small fur edges and painted patches follow the rib cage as it lifts.
  const cream = "#ffedd4",
    shade = "#c6a387",
    brown = "#72533f",
    dark = "#4f392f",
    light = "#fff5e3";
  function beans(x: number, y: number, angle: number, s: number) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(s, s);
    ellipse(0, 0, 11.6, 14, cream);
    ellipse(0, 2, 8, 7, "#efb399");
    path("M-6 4 Q-7 1 -4 0 Q-1 -6 2 -2 L6 1 Q9 8 2 7 Q-6 9 -6 4", "#a55140");
    ellipse(-7, -4, 2.25, 3.5, "#b3604d", -0.5);
    ellipse(-2.7, -8, 2.4, 3.4, "#b66049", -0.28);
    ellipse(3, -8, 2.4, 3.6, "#cd7157", 0.28);
    ellipse(7, -4, 2, 3.1, "#a64d43", 0.45);
    c.restore();
  }
  function kitty(a: number, b: number) {
    const twitch = pow(0.5 + 0.5 * cos(2 * a - 0.73), 20) * sin(8 * a);
    c.save();
    c.translate(-8, 9);
    tail(a, true);
    c.restore();
    path(
      "M126 616 Q141 611 160 611 L194 602 Q121 607 145 587 L218 566 L257 578 L304 544 L368 578 L430 622 L474 658 L507 647 Q520 651 507 665 L471 682 L429 673 L398 687 L385 736 Q361 783 355 741 L339 710 Q276 666 237 635 L186 628 L129 632 Q111 630 126 616",
      "#163e20",
    );
    for (let i = 0; i < 75; i++) {
      const u = rand(),
        x = 213 + u * 143,
        y = 625 + u * u * 61;
      c.beginPath();
      blade(x, y + rand(0, 8), rand(4, 16), -rand(5, 14), rand(1, 3));
      c.fillStyle = pick(["#123817", "#296220", "#163e20"]);
      c.fill();
    }
    tail(a, false);
    // Back right leg, with its own bent ankle and sunlit toes.
    path(
      "M375 603 Q417 604 445 637 L471 651 Q478 650 501 638 C511 631 523 637 515 648 L484 665 Q475 675 459 669 L431 660 L424 667 L407 660 L382 647",
      shade,
    );
    path(
      "M392 603 Q428 619 445 637 L445 633 L454 643 L452 638 L471 651 Q482 652 501 638 Q519 628 518 644 L479 663 Q473 668 465 665 L443 652 L449 660 L429 647 L430 651 L399 638",
      cream,
    );
    beans(509, 643, 1.03, 0.72);
    // Foreleg pointing up. The paw rolls during a deeper breath.
    c.save();
    c.translate(302, 557);
    c.rotate(0.027 * sin(4 * a) + 0.063 * twitch);
    c.translate(-302, -557);
    path("M267 566 Q283 552 292 532 L299 504 L321 502 L325 536 L333 557 L318 578", cream);
    path(
      "M270 557 L290 538 L299 510 L312 512 L305 526 L303 549 L299 542 L297 554 L291 551 L281 563",
      shade,
    );
    path("M284 552 L297 530 L299 512 L306 524 L304 539 L298 534 L290 554", brown);
    path("M297 511 Q287 482 308 484 Q328 480 320 510 L312 523Z", cream);
    beans(310, 498, -0.21, 1.05);
    c.restore();
    // Outstretched foreleg.
    path(
      "M287 551 L239 579 Q204 596 153 601 Q127 598 125 612 Q122 627 144 624 L174 617 L173 620 L206 620 Q252 635 277 623",
      shade,
    );
    path(
      "M252 568 Q219 594 144 602 Q125 602 127 616 L163 616 L206 606 L195 612 L232 609 L225 613 L256 596",
      cream,
    );
    path(
      "M161 617 L196 609 L190 614 L219 608 L215 611 L239 603 L245 621 L225 617 L229 620 L203 617 L192 618",
      "#a57f69",
    );
    beans(135, 614, -2.14, 0.8);
    // Belly, lit from the top right.
    c.save();
    c.translate(330, 634);
    c.rotate(0.4);
    c.scale(1 + 0.012 * b, 1 + 0.098 * b);
    c.rotate(-0.4);
    c.translate(-330, -634);
    const body =
      "M223 587 Q237 557 267 552 L264 548 L280 551 L278 546 L299 554 L295 548 L322 556 L320 552 L333 557 L347 553 L342 558 L369 568 L365 563 L389 579 L387 575 L408 587 L408 583 L432 603 L427 593 L441 614 L439 607 Q468 644 431 665 L433 660 L414 668 L419 669 L391 673 L381 699 L367 701 L333 682 L327 688 L318 677 L308 671 L309 675 L293 656 L295 665 L276 643 L280 652 L259 631 L258 638 L236 620 L228 608 L224 609Z";
    path(body, cream);
    c.save();
    c.clip(new Path2D(body));
    path(
      "M204 560 L228 579 L253 605 L247 589 L267 605 L260 587 L286 610 L278 599 L310 631 L307 616 L335 639 L355 674 L380 668 L401 685 L424 650 L412 646 L438 647 L452 622 L475 677 L383 733 L239 663",
      "#ddbaa0",
    );
    path(
      "M215 600 L248 617 L239 603 L263 624 L264 613 L282 641 L278 627 L304 656 L322 665 L358 713 L296 700 L245 654",
      "#af8971",
    );
    path(
      "M305 665 L297 648 L302 651 L301 627 L307 631 L311 616 L318 627 L320 619 L327 632 L329 627 L337 641 L335 655 L342 647 L343 668 L336 685 L311 682",
      brown,
    );
    path(
      "M310 673 L306 645 L316 658 L322 642 L324 651 L329 646 L331 668 L339 664 L336 685 L321 681",
      dark,
    );
    path(
      "M246 568 Q300 536 373 573 L349 570 L353 574 L305 567 L316 571 L272 571 L275 576 L255 580",
      light,
    );
    path("M359 623 Q375 622 402 646 L383 636 L387 641 L370 631 L375 637 L355 628 L362 629", "#e6c5ac");
    for (let j = 0; j < 530; j++) {
      const x = rand(221, 462),
        y = rand(542, 682);
      stroke(
        x,
        y,
        x + rand(1, 10),
        y + rand(-2, 6),
        pick(["#ffe5c841", "#fffbec35", "#ba836812", "#fbd4aa22"]),
        rand(0.4, 2.8),
      );
    }
    c.restore();
    for (let i = 0; i < 40; i++) {
      const x = rand(296, 431),
        y = 552 + (x - 296) * 0.16 + 0.00195 * (x - 296) ** 2;
      stroke(
        x,
        y + rand(1, 6),
        x + rand(4, 16),
        y + rand(-4, 3),
        pick([cream, "#f8e5cc", "#ffefd7"]),
        rand(0.6, 2.1),
      );
    }
    c.restore();
    // Relaxed hind paw, moving just a fraction with the hip.
    c.save();
    c.translate(361, 648);
    c.rotate(0.026 * sin(a * 4 - 0.9));
    c.translate(-361, -648);
    path(
      "M342 642 Q345 619 373 633 L397 647 L392 649 L406 650 L399 661 Q393 683 389 697 L395 688 L390 704 L394 702 L392 722 Q389 750 375 743 L371 727 Q366 702 340 685 L337 689 L337 675 L333 678 L339 660",
      cream,
    );
    path(
      "M334 675 L352 687 L351 679 L363 691 L361 684 L377 697 L369 696 L383 722 L375 737 Q366 702 341 687 L338 690 L339 681 L332 683",
      "#d4b297",
    );
    path("M351 655 L379 643 L367 652 L379 650 L361 660 L365 656", "#f3d8bd");
    beans(382, 733, -2.65, 0.91);
    c.restore();
    // Broken hairs along the silhouette catch the light and soften the shaded edges.
    for (let i = 0; i < 103; i++) {
      const x = rand(228, 333),
        y = 608 + (x - 228) * 0.665;
      stroke(
        x,
        y + rand(-4, 6),
        x + rand(2, 10),
        y + rand(4, 12),
        x < 293 ? pick(["#c59f86", "#c6a58c", "#d4b598"]) : pick(["#644637", "#735441"]),
        rand(0.55, 1.46),
      );
    }
    for (let i = 0; i < 47; i++) {
      const x = rand(388, 431),
        y = 662 - (x - 405) * 0.13;
      stroke(
        x,
        y + rand(-5, 3),
        x + rand(0, 9),
        y + rand(1, 7),
        pick(["#d4b197", "#fae3c6", "#e0bfa2"]),
        rand(0.6, 1.8),
      );
    }
    head(a, b, twitch);
  }
  function head(a: number, b: number, twitch: number) {
    c.save();
    c.translate(231, 575);
    c.rotate(-0.042 * b + 0.012 * sin(a * 2));
    c.translate(-231, -575 - b * 2);
    // Ear tufts, mask and cheeks.
    path("M208 536 Q212 520 207 504 L228 522 L236 530 L229 550", dark);
    path("M213 530 L210 508 L224 525 L218 523 L218 533", "#df9b76");
    path(
      "M188 552 Q199 523 223 523 L221 520 L235 526 L235 522 L248 531 Q260 537 259 552 L263 550 L258 561 L261 559 L248 572 Q234 587 203 591 L207 587 L196 586 L194 582 L185 578 L191 576 L182 573",
      cream,
    );
    path(
      "M185 549 L200 535 L198 530 L207 533 L216 523 L227 523 L232 530 L220 529 L212 536 L217 535 L205 546 L210 545 L211 555 L202 554 L212 557 L206 568 L204 583 L209 588 L204 590 L192 583 L193 586 L189 576 L183 578",
      brown,
    );
    path(
      "M190 568 L203 543 L202 552 L215 542 L207 556 L202 556 L203 562 L211 560 L202 570 L196 582 L191 578 L192 583 L186 576",
      dark,
    );
    path("M198 534 L210 517 L209 514 L221 523 L213 530 L209 527", "#9b7959");
    path("M226 525 L239 522 L238 525 L248 529 L245 531 L234 530 L237 528", "#72513b");
    path(
      "M203 586 L214 568 L211 574 L230 562 L225 570 L244 562 L238 568 L252 560 L250 565 L246 572 L256 568 L234 581 L239 579 L215 588 L221 584",
      "#d8b598",
    );
    path("M202 578 L211 566 L212 571 L215 565 L226 561 L218 570 L234 564 L214 582 L207 587", "#a78671");
    c.save();
    c.translate(193, 562);
    c.rotate(0.16 * twitch);
    c.translate(-193, -562);
    path("M194 547 Q175 545 154 550 Q164 570 187 576 L191 574 L199 544", "#68503b");
    path("M194 550 Q171 548 155 550 Q164 568 187 575 L189 570 L188 565", "#f7d4a4");
    path("M189 553 L161 553 Q171 568 185 571 L182 564 L188 565 L181 559", "#e79576");
    path("M167 555 L190 552 L185 556 L188 559 L180 557", "#9b563d");
    c.restore();
    path(
      "M213 554 Q209 544 221 538 Q226 529 235 530 Q246 526 251 538 Q263 551 240 559 L226 564 L229 558 L214 563 L218 558",
      light,
    );
    ink("M206 544 Q210 534 219 537 M236 532 Q241 527 246 530", dark, 2.25);
    path("M222 540 Q224 536 231 537 L229 542 L226 543", "#8f4f40");
    ink("M228 541 L230 545 Q231 547 234 543 M230 545 Q227 549 222 548", "#643f36", 1.32);
    if (b < 0.35) ellipse(230, 547, 1.55, 1.85 - b * 3, "#824439", -0.48);
    for (let i = 0; i < 3; i++) {
      ink(
        "M244 " + (537 + i * 3) + " Q259 " + (526 + i * 5) + " 282 " + (525 + i * 6),
        "#fff1c8ac",
        0.88,
      );
      ink(
        "M215 " + (551 + i * 3) + " Q199 " + (549 + i * 3) + " 178 " + (541 + i * 6),
        "#fff1c8a6",
        0.85,
      );
    }
    c.restore();
    // Short foreground blades interrupt the ground shadow.
    for (let i = 0; i < 150; i++) {
      const t = rand(),
        x = 171 + 184 * t,
        y = 627 + 106 * t * t + rand(-4, 7);
      c.fillStyle = pick(["#4c9137", "#6aab3e", "#437d31", "#31692a"]);
      c.beginPath();
      blade(x, y, rand(2, 11), rand(-10, 1) + 2 * sin(a * 3 + x * 0.03), rand(0.4, 1.2));
      c.fill();
    }
  }
  // Soft, ragged edges of two passing cloud banks.
  function shadeField(a: number) {
    c.save();
    const top = 94 + 72 * sin(a + 0.12) + 23 * sin(2 * a - 0.4);
    c.beginPath();
    c.moveTo(-3, -10);
    c.lineTo(W + 6, -10);
    for (let i = W + 5; i >= -4; i -= 2) {
      const y =
        top +
        0.016 * i +
        19 * sin(0.006 * i + a) +
        4 * sin(i * 0.039 - 3 * a) +
        sin(i * 0.34 + a) * 2.6 +
        sin(i * 1.1) * 1.7 +
        2 * sin(i * 0.128 - a * 3);
      c.lineTo(i, y);
    }
    c.closePath();
    c.fillStyle = gradient(top - 128, 165, ["#003a36eb", "#064835de", "#035139a2"]);
    c.fill();
    for (let i = 0; i < 360; i++) {
      const x = rand(-45, W + 32),
        y = top + 0.016 * x + 19 * sin(0.006 * x + a) + rand(-44, 12);
      stroke(
        x,
        y,
        x + rand(1, 22),
        y + rand(-1, 4),
        pick(["#06463860", "#2a654a50", "#134a4399", "#86b56669"]),
        rand(0.4, 2.1),
      );
    }
    // A second shadow drifts diagonally across the sleeping cat.
    const d = ((a / tau) * 2 + 0.11) % 1;
    const cx = W + 600 - (W + 1200) * d,
      cy = 332 + 493 * d;
    c.translate(cx, cy);
    c.rotate(0.23);
    c.scale(2.34, 1.07);
    const g = c.createRadialGradient(0, 0, 54, 0, 0, 254);
    g.addColorStop(0, "#06394768");
    g.addColorStop(0.59, "#0c456355");
    g.addColorStop(0.83, "#13516a34");
    g.addColorStop(1, "#1b667200");
    c.fillStyle = g;
    c.fillRect(-260, -260, 520, 520);
    c.restore();
    c.fillStyle = gradient(787, 217, ["#09412100", "#08443715", "#083d3569"]);
    c.fillRect(0, 787, W, 217);
  }
  function sleepy(a: number) {
    // Each exhale carries a pair of tiny, hand-lettered sleep marks.
    for (let i = 0; i < 2; i++) {
      const p = ((a * 4) / tau + 1.62 - i * 0.16) % 1;
      if (p > 0.69) continue;
      const u = p / 0.69;
      c.save();
      c.translate(236 + u * 30 + 5 * sin(u * 5 + i), 523 - u * 58);
      c.rotate(-0.24 + u * 0.3);
      c.globalAlpha = 0.9 * sin(PI * u) ** 0.72;
      const s = 0.44 + u * 0.86;
      c.scale(s, s);
      ink("M-4 -5 L4 -5 L-4 5 L5 5", "#2a5d3066", 3.7);
      ink("M-4 -6 L4 -6 L-4 4 L5 4", "#fff8cf", 2.45);
      c.restore();
    }
  }
  function render(seconds: number) {
    seed = 892;
    c = output;
    const a = tau * ((seconds % period) / period);
    c.drawImage(grass.canvas, 0, 0, W, H);
    breeze(a);
    // Slow intake, brief pause, then a longer release.
    const b = pow(0.5 - 0.5 * cos(4 * a), 0.83);
    placeCat();
    kitty(a, b);
    c.restore();
    seed = 9189;
    shadeField(a);
    for (let i = 0; i < W * 0.04; i++) {
      const u = rand(),
        v = rand(),
        sz = rand(0.71, 2.2);
      const x = ((u + seconds / period) % 1) * (W + 120) - 60,
        y = 100 + v * 812 + 19 * sin(a * 2 + i * 27) + 8 * cos(a * 4 + i);
      c.globalAlpha = 0.28 + 0.29 * sin(a * 3 + i) ** 2;
      ellipse(x, y, sz * 1.33, sz * 0.49, "#ffefb4", 0.8 * sin(i + a * 4));
    }
    c.globalAlpha = 1;
    placeCat();
    sleepy(a);
    c.restore();
    // Canopy shade behind the lettering leaves a sunlit clearing around the cat.
    const tint = c.createLinearGradient(0, 0, 0, catY - 56);
    tint.addColorStop(0, "#062e2398");
    tint.addColorStop(0.43, "#0c3727b6");
    tint.addColorStop(0.68, "#10342185");
    tint.addColorStop(0.92, "#0c392208");
    tint.addColorStop(1, "#0c392200");
    c.fillStyle = tint;
    c.fillRect(0, 0, W, H);
    // Two cabbage whites trace slow loops over the clearing.
    for (let i = 0; i < 2; i++) {
      const x = catX + catSize * ((i ? -199 : 190) + sin(a * 2 + i) * 32 + sin(a * 4 + 2 * i) * 8);
      const y = catY + catSize * (-194 + 29 * cos(3 * a + 2 * i) + 5 * sin(11 * a)) + i * 32;
      const flap = 0.15 + 0.85 * abs(sin(25 * a + i));
      c.save();
      c.translate(x, y);
      c.rotate(0.32 * cos(3 * a) + i * 0.72);
      c.scale(catSize * 0.7, catSize * 0.7);
      ellipse(-4 * flap, -4, 4 * flap, 8, "#fffbc6", -0.45 * flap);
      ellipse(4 * flap, -4, 4.8 * flap, 9, "#fffde3", 0.46 * flap);
      ellipse(-3 * flap, 2, 3.5 * flap, 3.8, "#ffe794");
      ellipse(3 * flap, 2, 3.3 * flap, 4, "#ffefa7");
      c.restore();
    }
    c.drawImage(grain.canvas, 0, 0, W, H);
  }
  return render;
}
// Seeded stereo ambience and four breathing cycles, phase-locked to the belly animation.
function napAudio(rate = 24000) {
  const channels = [new Float32Array(rate * period), new Float32Array(rate * period)];
  let seed = 101;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  let l = 0,
    m = 0,
    h = 0,
    wind = 0,
    other = 0,
    voice = 0,
    phase = 0;
  for (let i = 0; i < channels[0].length; i++) {
    const t = i / rate,
      u = t % 3,
      k = Math.floor(t / 3),
      a = (t * tau) / period;
    const noise = random();
    l += 0.032 * (noise - l);
    m += 0.14 * (noise - m);
    h += 0.32 * (noise - h);
    wind += 0.079 * (noise - wind);
    other += 0.052 * (random() - other);
    const inhale = sin(PI * min(1, u / 1.52)) ** 1.26,
      exhale = sin(PI * max(0, (u - 1.52) / 1.48)) ** 1.53;
    const s = inhale + 0.67 * exhale;
    const rateHz = 23 + 1.6 * sin(u * 3.2) + 0.5 * sin(a);
    phase += (tau * rateHz) / rate;
    const rough = 0.5 + 0.5 * sin(phase + noise * 0.19);
    const throb = pow(rough, 1.83);
    const purr =
      0.051 *
      s *
      (0.65 * sin(phase * 3) +
        0.47 * sin(phase * 4) +
        0.22 * sin(phase * 7 + 0.16 * sin(a * 2)) +
        0.11 * sin(phase * 11));
    const pitch = 145 + 42 * inhale + 19 * sin(3.2 * u) + [4, -3, 2, -7][k];
    voice += (tau * (pitch + noise * 9)) / rate;
    const nasal =
      0.035 * inhale ** 2 * (0.68 * sin(voice) + 0.33 * sin(2 * voice + 0.29) + 0.075 * sin(voice * 4));
    const breath =
      (0.19 * l + 0.1 * (m - l) + 0.033 * (h - m)) * (inhale * (0.34 + 1.2 * throb) + exhale * 0.65);
    const snore =
      breath +
      nasal * (0.36 + 0.6 * rough) +
      purr +
      0.007 * exhale ** 4 * sin(3 * voice + sin(phase) * 0.19);
    const air = 0.066 + 0.017 * sin(a * 3) + 0.012 * sin(a * 5);
    const fade = min(1, t * 20, (period - t) * 20);
    channels[0][i] = (snore + wind * air) * fade;
    channels[1][i] = (0.84 * snore + (0.55 * wind + 0.75 * other) * air) * fade;
  }
  return channels;
}
// Original piano and string score. All sources are synthesized locally at 24 kHz.
// Mix into circular buffers so that releases and room reflections cross the loop point.
const sampleRate = 24000;

type Stereo = [Float32Array, Float32Array];
function stereo(seconds: number): Stereo {
  const size = Math.round(seconds * sampleRate);
  return [new Float32Array(size), new Float32Array(size)];
}
function mix(track: Stereo, sample: Float32Array, at: number, level: number, pan = 0, rate = 1) {
  const [l, r] = track;
  const left = level * Math.sqrt((1 - pan) * 0.5),
    right = level * Math.sqrt((1 + pan) * 0.5);
  let i = Math.round(at * sampleRate) % l.length;
  for (let pos = 0; pos < sample.length - 1; pos += rate) {
    const j = Math.floor(pos),
      v = sample[j] + (sample[j + 1] - sample[j]) * (pos - j);
    l[i] += v * left;
    r[i] += v * right;
    if (++i === l.length) i = 0;
  }
}
function renderVoice(seconds: number, fn: (t: number) => number) {
  const values = new Float32Array(Math.round(seconds * sampleRate));
  for (let i = 0; i < values.length; i++) {
    const t = i / sampleRate;
    values[i] = fn(t) * Math.min(1, t * 700, (seconds - t) * 32);
  }
  return values;
}
function score() {
  // "Under the Clover" • 16 bars, 6/8, dotted quarter = 40. One unit is an eighth note.
  // Bass, three inner voices and melody events [beat, MIDI note, accent].
  type Bar = [number, number, number, number, [number, number, number?][]];
  const bars: Bar[] = [
    [
      31,
      50,
      54,
      59,
      [
        [0, 71],
        [1.5, 69, 0.74],
        [3, 66, 0.86],
        [5, 62, 0.53],
      ],
    ],
    [
      38,
      54,
      57,
      61,
      [
        [0, 64],
        [2, 66, 0.7],
        [3, 69, 0.88],
      ],
    ],
    [
      35,
      50,
      54,
      57,
      [
        [0, 73],
        [2, 74, 0.72],
        [3, 71, 0.84],
      ],
    ],
    [
      33,
      52,
      57,
      61,
      [
        [0, 69],
        [3.5, 64, 0.62],
        [5, 66, 0.54],
      ],
    ],
    [
      31,
      50,
      54,
      59,
      [
        [0, 67],
        [1, 69, 0.72],
        [2, 71, 0.86],
        [4, 74, 0.67],
      ],
    ],
    [
      30,
      50,
      57,
      61,
      [
        [0, 73],
        [2.5, 69, 0.77],
        [4, 66, 0.64],
      ],
    ],
    [
      28,
      50,
      55,
      59,
      [
        [0, 64],
        [2, 67, 0.75],
        [3.5, 71, 0.76],
      ],
    ],
    [
      33,
      52,
      55,
      61,
      [
        [0, 69],
        [4, 73, 0.56],
        [5, 76, 0.46],
      ],
    ],
    [
      31,
      50,
      54,
      59,
      [
        [0, 78],
        [1.5, 74, 0.78],
        [3, 71, 0.83],
        [5, 69, 0.51],
      ],
    ],
    [
      38,
      54,
      57,
      61,
      [
        [0, 73],
        [2, 69, 0.73],
        [3, 66, 0.84],
      ],
    ],
    [
      35,
      50,
      54,
      57,
      [
        [0, 62],
        [1, 66, 0.75],
        [2, 69, 0.71],
        [4, 71, 0.8],
      ],
    ],
    [
      33,
      52,
      57,
      61,
      [
        [0, 73],
        [2, 76, 0.74],
        [4, 73, 0.63],
      ],
    ],
    [
      31,
      50,
      54,
      59,
      [
        [0, 71],
        [2, 74, 0.8],
        [3, 78, 0.81],
        [4.5, 76, 0.62],
      ],
    ],
    [
      30,
      50,
      57,
      61,
      [
        [0, 73],
        [2.5, 69, 0.7],
        [4, 66, 0.62],
      ],
    ],
    [
      28,
      50,
      55,
      59,
      [
        [0, 67],
        [2, 64, 0.82],
        [3, 62, 0.71],
      ],
    ],
    [
      33,
      52,
      55,
      62,
      [
        [0, 64],
        [2, 69, 0.64],
        [4, 66, 0.53],
      ],
    ],
  ];
  const song = stereo(bars.length * 3);
  const { sin, exp } = Math;
  const hz = (key: number) => 440 * 2 ** ((key - 69) / 12);
  // Two slightly detuned strings, a hammer transient and faster-decaying upper partials.
  function keySample(f: number) {
    return renderVoice(4.7, (t) => {
      const a = tau * f * t;
      return (
        (1 - exp(-t * 175)) *
        ((0.67 * sin(a) + 0.33 * sin(a * 1.0019)) * exp(-t * 1.38) +
          0.34 * sin(a * 2.001) * exp(-t * 2.6) +
          0.2 * sin(a * 3.005) * exp(-t * 4.8) +
          0.09 * sin(a * 4.016) * exp(-t * 5.8) +
          0.065 * sin(a * 6.04) * exp(-t * 13) +
          0.08 * sin(a * 8.15) * exp(-t * 65))
      );
    });
  }
  const lowKey = keySample(hz(54)),
    highKey = keySample(hz(72));
  const bass = renderVoice(3.9, (t) => {
    const a = tau * hz(33) * t;
    return (1 - exp(-t * 25)) * exp(-t * 1.34) * (sin(a) + 0.43 * sin(2 * a) + 0.16 * sin(3 * a));
  });
  const strings = renderVoice(4.35, (t) => {
    const a = tau * hz(57) * t + 0.05 * sin(29 * t);
    return (
      Math.sin((Math.PI * t) / 4.35) ** 1.6 *
      (0.45 * sin(a) +
        0.3 * sin(a * 0.994) +
        0.25 * sin(a * 1.006) +
        0.14 * sin(2 * a) +
        0.075 * sin(3 * a))
    );
  });
  const play = (at: number, k: number, vol: number, pan: number) => {
    const high = k >= 64;
    mix(song, high ? highKey : lowKey, at, vol, pan, hz(k) / hz(high ? 72 : 54));
  };
  bars.forEach(([root, lo, mid, hi, notes], i) => {
    const start = i * 3;
    mix(song, bass, start, 0.129, -0.045, hz(root) / hz(33));
    [lo, mid, hi].forEach((k, j) => {
      const pan = [-0.45, 0.32, -0.17][j];
      mix(song, strings, start + 0.03 * j, 0.045, pan, hz(k) / hz(57));
      play(start + [0.04, 0.517, 1.014][j], k, [0.079, 0.063, 0.057][j], pan);
    });
    play(start + 1.513, root + 12, 0.072, -0.31);
    play(start + 2.023, mid, 0.048, 0.33);
    if (i % 2 === 0) play(start + 2.501, hi, 0.046, -0.22);
    for (const [beat, k, vel = 1] of notes) {
      const at = start + beat * 0.5 + 0.012 * Math.sin(k + i) + 0.024;
      play(at, k, 0.144 * vel, (k - 66) * 0.023);
      if (i >= 8 && i < 14 && beat === 0) play(at + 0.018, k - 12, 0.046, -0.37);
    }
  });
  // Stereo early reflections followed by a diffuse, decaying tail.
  for (const [delay, gain] of [
    [0.047, 0.135],
    [0.073, 0.122],
    [0.129, 0.106],
    [0.176, 0.104],
    [0.267, 0.094],
    [0.388, 0.075],
    [0.503, 0.083],
    [0.751, 0.055],
  ]) {
    const offset = Math.round(delay * sampleRate),
      [l, r] = song;
    const oldL = l.slice(-offset),
      oldR = r.slice(-offset);
    for (let i = l.length - 1; i >= 0; i--) {
      l[i] += (i < offset ? oldR[i] : r[i - offset]) * gain;
      r[i] += (i < offset ? oldL[i] : l[i - offset]) * gain;
    }
  }
  return song;
}
