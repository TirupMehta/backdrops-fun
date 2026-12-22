/* eslint-disable prefer-const -- ported from her own library, kept as written */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type CosmosMode = "light" | "dark";

export interface CosmosExpressProps {
  defaultMode?: CosmosMode;
  /** Drive the scene from outside (the page's own theme). It tweens, it never remounts. */
  mode?: CosmosMode;
  className?: string;
  /** Defaults to the viewport height. Supply a height to embed in a smaller section. */
  style?: CSSProperties;
}

/** Full-bleed interactive meadow. The sky texture is embedded at the end of the file. */
export default function CosmosExpress({
  defaultMode = "light",
  mode: controlled,
  className = "",
  style,
}: CosmosExpressProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof mountScene> | null>(null);
  const [localMode, setMode] = useState<CosmosMode>(defaultMode);
  const mode = controlled ?? localMode;
  // When the page drives the scene, follow the page. The engine tweens between
  // day and night on its own, so this costs a tween, not a rebuild.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = mountScene(canvas);
    scene.current = engine;
    return () => {
      engine.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    scene.current?.setMode(mode);
  }, [mode]);

  return (
    <div
      className={`cosmos-express ${className}`}
      style={style}
      data-mode={mode}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        const k = e.key.toLowerCase();
        if (k === "d" || k === "n") setMode(k === "d" ? "light" : "dark");
        if (k === " " && e.target === canvasRef.current) {
          e.preventDefault();
          scene.current?.togglePause();
        }
      }}
    >
      <style>{styles}</style>

      <canvas
        ref={canvasRef}
        tabIndex={0}
        role="img"
        aria-label="A green train rolls through a meadow of pink and white cosmos. Move across the flowers for a breeze, tap to scatter petals, or tap the train to pause it. Space pauses the whole scene. D and N switch day and night."
      ></canvas>
    </div>
  );
}

const styles = `.cosmos-express{position:relative;isolation:isolate;overflow:hidden;width:100%;height:100vh;height:100dvh;user-select:none;background:#77a4da}
.cosmos-express[data-mode="dark"]{background:#0c1937}
.cosmos-express *{box-sizing:border-box}
.cosmos-express canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}
.cosmos-express nav{position:absolute;z-index:1;top:max(20px,env(safe-area-inset-top));right:max(22px,env(safe-area-inset-right));
display:flex;gap:2px;padding:4px;background:rgba(30,49,75,.28);border:1px solid #ffffff66;border-radius:100px;
box-shadow:0 2px 10px #051d4210,inset 0 1px 1px #ffffff26;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
.cosmos-express button{border:0;padding:0;color:#fff;background:none;display:grid;place-items:center;cursor:pointer;width:36px;height:36px;border-radius:100%;transition:background .35s,color .35s;outline-offset:4px;touch-action:manipulation}
.cosmos-express .cosmos-separator{width:1px;height:19px;align-self:center;background:#ffffff69;margin:0 4px}
.cosmos-express .cosmos-error{position:absolute;top:76px;right:18px;padding:7px 12px;color:#fff;background:#14223edb;border-radius:12px;font:13px system-ui}
.cosmos-express button:hover{background:#ffffff26}
.cosmos-express button[aria-pressed=true]{color:#26394e;background:#fffdf8;box-shadow:0 1px 5px #13294826}
.cosmos-express svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transition:transform .45s}
.cosmos-express button:hover svg{transform:rotate(-18deg)}
@media(max-width:600px){.cosmos-express nav{top:max(14px,env(safe-area-inset-top));right:14px}}
@media(prefers-reduced-motion:reduce){.cosmos-express button,.cosmos-express svg{transition:none}}
`;

type Context = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
type Pair = [HTMLCanvasElement, HTMLCanvasElement];
type ColorStop = string | [number, string];
interface Plant {
  x: number;
  y: number;
  dia: number;
  head: Pair;
  stem: Pair;
  row: number;
  ph: number;
  rate: number;
  rot: number;
  k: number;
  lean: number;
  push: number;
  vel: number;
  shade: number;
}
interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  f: number;
  r: number;
  born: number;
  color: string;
}
function context2D(canvas: HTMLCanvasElement, alpha = true) {
  const c = canvas.getContext("2d", { alpha });
  if (!c) throw new Error("Canvas 2D is unavailable");
  return c;
}

// Instance-local physics, sprites and drawing state. Animation never triggers a React render.
function mountScene(screenCanvas: HTMLCanvasElement) {
  const ctx = context2D(screenCanvas, false);
  let soundtrack: ReturnType<typeof createSoundtrack> | undefined;
  const texture = new Image();
  let disposed = false,
    ready = false,
    frame = 0;
  const observer = new ResizeObserver(() => {
    if (ready && !disposed) layout();
  });
  const { sin, cos, PI, exp, min, max, abs, floor, sqrt, pow } = Math,
    TAU = PI * 2;
  let seed = 95;
  function rnd(a = 0, b = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return a + ((b - a) * seed) / 4294967296;
  }
  const pick = <T,>(a: T[]) => a[floor(rnd(0, a.length))],
    clamp = (a: number, b = 0, c = 1) => max(b, min(c, a));
  function surface(w: number, h: number, s = 1) {
    const el = document.createElement("canvas");
    el.width = Math.ceil(w * s);
    el.height = Math.ceil(h * s);
    const c = context2D(el);
    c.scale(s, s);
    return c;
  }
  function rect(c: Context, x: number, y: number, w: number, h: number, f: Fill, r = 0) {
    c.fillStyle = f;
    if (r) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    } else c.fillRect(x, y, w, h);
  }
  function oval(c: Context, x: number, y: number, a: number, b: number, f: Fill, angle = 0) {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, TAU);
    c.fill();
  }
  function line(c: Context, x: number, y: number, u: number, v: number, f: Fill, w = 1) {
    c.strokeStyle = f;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function stops(g: CanvasGradient, colors: ColorStop[]) {
    colors.forEach((v, i) =>
      Array.isArray(v) ? g.addColorStop(...v) : g.addColorStop(i / (colors.length - 1), v),
    );
    return g;
  }
  function grad(c: Context, y: number, h: number, ...colors: ColorStop[]) {
    return stops(c.createLinearGradient(0, y, 0, y + h), colors);
  }
  function glow(c: Context, x: number, y: number, r: number, ...colors: ColorStop[]) {
    return stops(c.createRadialGradient(x, y, 0, x, y, r), colors);
  }
  function glowSpot(c: Context, x: number, y: number, r: number, ...colors: ColorStop[]) {
    rect(c, x - r, y - r, 2 * r, 2 * r, glow(c, x, y, r, ...colors));
  }
  function pixels(c: Context, edit: (a: Uint8ClampedArray, i: number, x: number, y: number) => void) {
    const w = c.canvas.width,
      h = c.canvas.height,
      m = c.getImageData(0, 0, w, h),
      a = m.data;
    for (let i = 0; i < a.length; i += 4) {
      if (a[i + 3]) edit(a, i, (i / 4) % w, floor(i / 4 / w));
    }
    c.save();
    c.resetTransform();
    c.putImageData(m, 0, 0);
    c.restore();
  }
  function cool(c: Context) {
    const d = surface(c.canvas.width, c.canvas.height);
    d.drawImage(c.canvas, 0, 0);
    pixels(d, (a, i) => {
      const r = a[i],
        g = a[i + 1],
        b = a[i + 2],
        l = (r * 0.32 + g * 0.49 + b * 0.19) / 255,
        rim = pow(l, 3);
      a[i] = 3 + r * 0.325 + 42 * rim;
      a[i + 1] = 6 + g * 0.39 + 48 * rim;
      a[i + 2] = 14 + b * 0.53 + 74 * rim + g * 0.074;
    });
    return d.canvas;
  }
  function layer(c: Context): Pair {
    return [c.canvas, cool(c)];
  }
  function paint(c: Context, p: Pair, t: number, ...args: [number, number, number, number]) {
    if (t < 1) c.drawImage(p[0], ...args);
    if (t > 0) {
      const alpha = c.globalAlpha;
      c.globalAlpha = alpha * t;
      c.drawImage(p[1], ...args);
      c.globalAlpha = alpha;
    }
  }
  let sky: Pair,
    stars: [number, number, number, number][] = [],
    moon: HTMLCanvasElement;
  let clearSky: Float32Array;
  function makeSky() {
    clearSky = new Float32Array(texture.width * texture.height);
    const w = texture.width,
      h = texture.height,
      d = surface(w, h),
      n = surface(w, h);
    d.drawImage(texture, 0, 0);
    // Extend a neighboring piece of sky over the distant mast. The mast is drawn with the track.
    d.drawImage(texture, 124, 222, 32, 18, 164, 222, 32, 18);
    n.drawImage(d.canvas, 0, 0);
    pixels(n, (a, i, x, y) => {
      const r = a[i],
        g = a[i + 1],
        b = a[i + 2],
        v = y / h;
      const k = clamp(1 - (b - r - 9) / 78),
        lum = (r * 0.6 + g * 0.4) / 255,
        edge = pow(clamp((lum - 0.45) / 0.55), 3),
        light = exp(-((x - 180) ** 2 + (y - 84) ** 2) / 75000);
      a[i] = 6 + v * v * 25 + k * (6 + edge * (49 + 53 * light));
      a[i + 1] = 13 + v * v * 37 + k * (10 + edge * (69 + 63 * light));
      a[i + 2] = 35 + v * 42 + k * (16 + edge * (78 + 79 * light));
      clearSky[x + w * y] = clamp((0.36 - k) * 3.5);
      if (k < 0.12 && rnd() < 0.008) stars.push([x / w, v, rnd(0.35, 1.55), rnd(0, TAU)]);
    });
    sky = [d.canvas, n.canvas];
    const m = surface(100, 100, 2);
    m.save();
    m.beginPath();
    m.arc(50, 50, 43, 0, TAU);
    m.clip();
    rect(m, 0, 0, 100, 100, glow(m, 35, 31, 72, "#fffffb", "#f4f8ff", "#b0cced"));
    for (let i = 0; i < 420; i++) {
      const x = rnd(8, 92),
        y = rnd(6, 95);
      if (sin(x / 9) + cos(y / 7) + sin(x / 7 + y / 9) < 0.65)
        oval(m, x, y, rnd(0.4, 6), rnd(0.6, 5), "#849bc614");
    }
    m.restore();
    moon = m.canvas;
  }
  let W = 1600,
    H = 900,
    scale = 1,
    time = 0,
    night = 0,
    target = 0,
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
    trainStopped = false;
  const pointer = { x: -2000, y: -2000, dx: 0, active: false },
    cam = { x: 0, y: 0 };

  function drawSky(t: number) {
    // Shear the cloud layer at different speeds near the horizon and at its crown.
    // The extra margin keeps the frame covered through the entire motion cycle.
    const w = max(1310, W + 154);
    const left = (W - w) * 0.5 + max(0, 1310 - W - 154) * 0.3;
    const x = left + cam.x * 3 + sin(time * 0.104) * 48;
    const y = -10 + cam.y * 2 + sin(time * 0.13) * 4;
    const shear = 0.042 * sin(time * 0.163);
    const height = 448 + 5 * sin(time * 0.18);
    ctx.save();
    ctx.transform(1, 0, shear, 1, x, y);
    paint(ctx, sky, t, 0, 0, w, height);
    ctx.restore();
    if (t <= 0) return;
    ctx.save();
    // Sample the cloud mask at a star's current position so it slips behind moving clouds.
    const visibility = (sx: number, sy: number) => {
      const u = floor(((sx - x - shear * (sy - y)) / w) * texture.width);
      const v = floor(((sy - y) / height) * texture.height);
      return clearSky[u + v * texture.width] ?? 0;
    };
    for (const [sx, sy, r, p] of stars) {
      const a = left + w * sx + cam.x * 1.4 + sin(time * 0.074) * 9,
        b = sy * 433 + cam.y * 1.1 + cos(time * 0.067) * 3;
      if (a < 0 || a > W) continue;
      const brightness =
        0.52 + 0.34 * sin(time * (1.14 + r * 0.84) + p) + 0.14 * sin(time * 3.6 + 2 * p);
      ctx.globalAlpha = t * brightness * visibility(a, b);
      oval(ctx, a, b, r * (0.49 + brightness * 0.32), r * (0.49 + brightness * 0.32), "#ecf5ff");
      if (r > 1.44) {
        glowSpot(ctx, a, b, 6, "#c4e5ff88", "#9ccaff00");
        if (brightness > 0.73) {
          const size = 14 * (brightness - 0.73);
          line(ctx, a - size, b, a + size, b, "#fff9", 0.7);
          line(ctx, a, b - size * 1.4, a, b + size * 1.4, "#fff9", 0.7);
        }
      }
    }
    // Short, staggered shooting stars with tapered tails.
    const cycle = time + 6.2,
      pass = floor(cycle / 9.4),
      u = (cycle % 9.4) / 1.16;
    if (u < 1) {
      if (!paused && t > 0.65 && u < 0.17) soundtrack?.meteor(pass);
      const length = min(300, W * 0.38),
        a = W * (0.3 + 0.055 * cos(pass * 2.4)) - u * length;
      const b = 26 + 30 * (1 + sin(pass * 7.2)) + u * 97;
      const dx = length * 0.36,
        dy = 35;
      ctx.globalAlpha = t * sin(PI * u) * visibility(a, b);
      const tail = stops(ctx.createLinearGradient(a, b, a + dx, b - dy), [
        "#fff",
        "#cde6ff92",
        "#a2cdff00",
      ]);
      line(ctx, a, b, a + dx, b - dy, tail, 1.6);
      glowSpot(ctx, a, b, 8, "#fff", "#bbddff00");
    }
    ctx.globalAlpha = t;
    const mx = max(69, W * 0.195) + cam.x * 2,
      my = 133 + cam.y * 2;
    glowSpot(ctx, mx, my, 210, "#cae2ff88", "#79a9ff24", "#6a9efe00");
    glowSpot(ctx, mx, my, 70, "#ffffffba", "#cfeaff55", "#accfff00");
    ctx.drawImage(moon, mx - 36, my - 36, 72, 72);
    ctx.restore();
  }
  // One carriage spans 650 world units. Moving these cached drawings independently
  // of the meadow keeps every window and wheel attached to its car.
  const pitch = 650,
    cars: Pair[] = [];
  function carriage(index: number, n: boolean) {
    const c = surface(pitch, 160, 1.6),
      C = (a: string, b: string) => (n ? b : a);
    seed = 201 + 71 * index;
    rect(c, 0, 31, pitch, 67, C("#22262b", "#050811"));
    for (let i = 0; i < 650; i += 4) rect(c, i, 34, 2, 61, C("#111218", "#040614"));
    rect(c, 0, 102, pitch, 7, "#171820");
    rect(c, 6, 72, 638, 29, "#171821");
    rect(c, 75, 97, 510, 25, "#252325");
    for (let x = 92; x < 542; x += 77) rect(c, x, 102, 65, rnd(21, 29), C("#383437", "#0b0e15"), 2);
    for (const x of [79, 565]) {
      rect(c, x - 50, 103, 100, 18, "#181719", 4);
      for (const b of [-28, 28]) {
        oval(c, x + b, 123, 15, 15, "#111116");
        oval(c, x + b, 123, 8, 8, "#303136");
        rect(c, x + b - 7, 109, 14, 11, "#17171c");
      }
    }
    // Rooftop equipment, seam lines, and the rounded steel roof.
    for (let x of [52, 280, 495]) {
      x += rnd(-19, 18);
      const b = rnd(57, 93);
      rect(c, x, 11, b, 10, C("#444049", "#1c2131"), 3);
      rect(c, x + 1, 11, b - 2, 1.7, C("#c8c3c0", "#687493"));
      for (let j = 4; j < b - 4; j += 4) rect(c, x + j, 14, 2, 5, "#171c2b88");
    }
    rect(
      c,
      10,
      18,
      630,
      39,
      grad(
        c,
        18,
        20,
        ...(n
          ? ["#98a4b9", "#4d576e", "#23273a", "#111525"]
          : ["#fbf3e7", "#c7c3c0", "#908b89", "#575554"]),
      ),
      12,
    );
    for (let x = 24; x < 636; x += 31) rect(c, x, 20, 1, 11, "#20252e22");
    rect(
      c,
      10,
      31,
      630,
      77,
      grad(
        c,
        31,
        77,
        ...(n
          ? ["#1b323c", "#143132", "#0a2127", "#08121c"]
          : ["#496254", "#465e52", "#254c40", "#16362c"]),
      ),
      3,
    );
    rect(c, 10, 33, 630, 2, "#09171990");
    rect(c, 10, 37, 630, 2.8, C("#e0c578", "#ae8351"));
    rect(c, 10, 80, 630, 5.4, C("#eed894", "#bd915c"));
    rect(c, 10, 86, 630, 1.3, C("#9a8453", "#493526"));
    rect(c, 10, 104, 630, 3, "#10191bd0");
    for (let i = 0; i < 30; i++) rect(c, rnd(11, 638), 40, 1, rnd(50, 63), "#ffffff06");
    function windowPane(x: number, y: number, w: number, h: number, door = false) {
      rect(c, x - 2, y - 2, w + 4, h + 4, "#142123", 4);
      rect(c, x - 1, y - 1, w + 2, h + 2, C("#dcd8cc", "#5b6263"), 3.7);
      const lit = n && rnd() > 0.072;
      c.save();
      c.beginPath();
      c.roundRect(x, y, w, h, 3);
      c.clip();
      if (lit) {
        const b = pick(["#e49345", "#d98439", "#d88a48", "#ffb951", "#bf753b"]);
        rect(c, x, y, w, h, grad(c, y, h, b, "#ffe4ab", "#fff0bd", b));
        rect(c, x + 3, y + 2, w * 0.77, 2.5, "#fffcdb");
        rect(c, x + w * 0.74, y, 1.7, h, "#76472a77");
        if (rnd() < 0.55) {
          const a = x + w * rnd(0.3, 0.7);
          oval(c, a, y + h - 10, 4.8, 5.9, "#543126cb");
          oval(c, a + 2, y + h, 11, 7, "#49271ed9");
        }
        rect(c, x, y + h - 4, w, 4, "#5f34195c");
      } else {
        const b = rnd();
        rect(
          c,
          x,
          y,
          w,
          h,
          grad(
            c,
            y,
            h,
            ...(n
              ? ["#0e1d35", "#384657"]
              : ["#27282d", "#475564", b < 0.4 ? "#94a1ad" : "#667587", "#5d6e76"]),
          ),
        );
        rect(c, x + 2, y + 4, w - 3, 1, "#feffff44");
        if (!door && b < 0.65) {
          const h2 = rnd(9, 23);
          rect(c, x + 3, y + h - h2, w * 0.77, h2, C("#e4dddd8f", "#73819b4f"), 1);
        }
        rect(c, x, y, 5, h, "#14121842");
        rect(c, x + w - 5, y, 6, h, "#ffffff2c");
        c.translate(x + 6, y);
        c.transform(1, 0, -0.32, 1, 0, 0);
        rect(c, w * 0.41, 0, w * 0.43, h, "#d0e7ff24");
      }
      c.restore();
      if (!door) {
        rect(c, x, y + 10, w, 2.6, C("#25292c", "#38281f"));
        rect(c, x, y + 10, w, 1, C("#d0d1cd", "#9d8463"));
      }
      if (lit) glowSpot(c, x + w * 0.5, y + h * 0.5, w * 0.94, "#ffba4970", "#ff973000");
    }
    for (let x of [32, 87, 142, 197, 252, 357, 412, 467, 522, 577]) windowPane(x, 46, 41, 28);
    // Shift the door pair slightly between car types.
    const door = index % 2 ? 319 : 315;
    rect(c, door - 13, 42, 42, 64, "#142322", 2);
    for (let i = 0; i < 2; i++) {
      let x = door - 11 + i * 19;
      rect(c, x, 44, 17.5, 60, C("#3f5444", "#1c2e2d"));
      rect(c, x, 80, 17.5, 5, C("#d7b96a", "#ab824e"));
      windowPane(x + 2.5, 48, 12, 23, true);
      rect(c, x + 1, 46, 1.2, 54, "#cdb997a1");
    }
    rect(c, door - 15, 105, 47, 2.5, "#797271");
    for (const x of [14, 631]) {
      rect(c, x, 35, 2, 67, "#00000060");
      rect(c, x + 3, 35, 1.5, 63, "#ffffff52");
    }
    for (let x = 0; x < 650; x += 650 / 3) rect(c, x + 54, 92, 19, 3, "#ddddbb69");
    rect(
      c,
      10,
      19,
      630,
      87,
      stops(c.createLinearGradient(10, 0, 640, 0), [
        "#ffffff23",
        "#ffffff00",
        "#00050a1a",
        "#fffffa06",
        "#00041124",
      ]),
    );
    pixels(c, (a, i) => {
      const k = rnd(-5, 5);
      a[i] += k;
      a[i + 1] += k;
      a[i + 2] += k;
    });
    const soft = surface(1040, 256);
    soft.filter = "blur(1.05px)";
    soft.drawImage(c.canvas, 0, 0);
    return soft.canvas;
  }
  let travel = 0,
    speed = 1;
  function drawRail(t: number) {
    const base = 400 + cam.y * 3,
      shift = (travel + W / 2 - 585 + cam.x * 7) % (pitch * cars.length);
    rect(
      ctx,
      0,
      base + 23,
      W,
      133,
      "rgb(" + [140 - 115 * t, 154 - 121 * t, 170 - 115 * t].join(",") + ")",
    );
    rect(ctx, 0, base + 126, W, 40, "#17171e");
    const post = W * 0.18 + cam.x * 4;
    line(ctx, post, base - 11, post, base + 34, t > 0.5 ? "#303852" : "#6b6672", 3);
    line(ctx, post, base - 6, post + 30, base + 4, "#545668", 2);
    line(ctx, post + 6, base + 11, post + 19, base + 2, "#595764", 2);
    for (let i = floor(-shift / pitch); i * pitch + shift < W; i++) {
      const x = i * pitch + shift,
        y = base + sin((i % 4) * PI * 0.5 + (travel * TAU) / 433.33333333) * 0.45;
      paint(ctx, cars[((i % cars.length) + cars.length) % cars.length], t, x, y, pitch + 0.6, 160);
    }
    // Haze on the sunlit metal recedes as dusk falls.
    ctx.globalAlpha = 1 - t;
    rect(
      ctx,
      0,
      base + 17,
      W,
      108,
      stops(ctx.createLinearGradient(0, 0, W, 0), ["#fff0de38", "#fff0de09", "#becdff0a"]),
    );
    ctx.globalAlpha = 1;
  }
  // Cosmos heads. Individual petals have rippled margins, radiating veins,
  // and different amounts of cupping depending on their angle to the viewer.
  const palettes = [
    ["#fffef5", "#fff8f4", "#e1cbd4", "#b48b94"],
    ["#ffedf1", "#ffc2d6", "#ee81a7", "#b43c71"],
    ["#ff9eca", "#f673ad", "#d14483", "#972055"],
    ["#ffd5e5", "#ffa3bf", "#e46598", "#ab325f"],
    ["#fffefb", "#fff6e6", "#e0dae1", "#c6a3a5"],
  ];
  const heads: Pair[][] = [],
    stalks: Pair[] = [];
  function blossom(type: number, angle: number) {
    const c = surface(144, 144),
      f = palettes[type],
      tilt = angle,
      roll = rnd(0, TAU),
      count = pick([8, 8, 8, 9]);
    c.translate(72, 72);
    c.rotate(rnd(-0.42, 0.42));
    const petals: { a: number; depth: number }[] = [];
    for (let j = 0; j < count; j++) {
      let a = (j * TAU) / count + roll + rnd(-0.095, 0.095);
      petals.push({ a, depth: sin(a) });
    }
    petals.sort((a, b) => a.depth - b.depth);
    for (const { a, depth } of petals) {
      c.save();
      c.scale(1, tilt);
      const rise = (1 - tilt) * rnd(6, 17);
      c.transform(cos(a), sin(a) - rise / (59 * tilt), -sin(a), cos(a), 0, 0);
      let l = rnd(51, 63),
        w = rnd(18, 25);
      c.beginPath();
      c.moveTo(1, -1);
      c.bezierCurveTo(14, -4, 26, -w * 1.04, l * 0.87, -w);
      for (let i = 0; i <= 12; i++) {
        const q = i / 6 - 1;
        c.lineTo(l * (1 - 0.11 * q * q) + rnd(-1.9, 1.9) - (i % 4 === 2 ? rnd(1.3, 4) : 0), q * w);
      }
      c.bezierCurveTo(l * 0.51, w * 1.16, 17, 5, 2, 2);
      c.closePath();
      c.fillStyle = stops(c.createLinearGradient(4, 0, l, 0), [f[3], f[2], f[1], f[0]]);
      c.fill();
      c.clip();
      rect(
        c,
        0,
        -w * 1.2,
        75,
        w * 2.4,
        grad(c, -w, 2 * w, "#3b0e3a41", "#ffffff22", "#35152713", "#fffbfa00", "#752a574b"),
      );
      for (let k = -11; k <= 11; k++) {
        const b = (k / 11) * w;
        c.beginPath();
        c.moveTo(6, b * 0.1);
        c.quadraticCurveTo(l * 0.45, b * 0.45 + rnd(-3, 3), l + 2, b);
        c.lineWidth = rnd(0.38, 1.7);
        c.strokeStyle = k % 2 ? "#fff7ec3d" : "#7b285520";
        c.stroke();
      }
      if (depth > 0.1) rect(c, 0, -26, 69, 52, "rgba(78,10,60," + depth * 0.115 + ")");
      c.restore();
    }
    c.scale(1, max(0.38, tilt));
    oval(c, 0, 1, 14, 13, "#9a551b");
    oval(c, 0, 0, 12, 12, "#d59113");
    for (let i = 0; i < 132; i++) {
      const a = rnd(0, TAU),
        r = sqrt(rnd()) * 13;
      oval(
        c,
        r * cos(a),
        sin(a) * r - 2,
        rnd(0.7, 2.1),
        rnd(0.8, 2.2),
        pick(r > 9 ? ["#ffcd43", "#ffdd73", "#da8f0b"] : ["#dc8b05", "#e9ad19", "#9f5816", "#f7c63a"]),
      );
    }
    pixels(c, (a, i) => {
      const k = rnd(-9, 9);
      a[i] += k;
      a[i + 1] += k;
      a[i + 2] += k;
    });
    return layer(c);
  }
  function stalk() {
    const c = surface(144, 340),
      p = pick(["#687532", "#687031", "#809343", "#8e943c", "#557235"]);
    const lean = rnd(-27, 27);
    function twig(x: number, y: number, a: number, len: number, b: string) {
      const dx = cos(a) * len,
        dy = sin(a) * len;
      line(c, x, y, x + dx, y + dy, b, 1.7);
      for (let j = 0; j < 9; j++) {
        const d = rnd(0.12, 0.94),
          k = a + rnd(0.22, 1.08) * (j % 2 ? 1 : -1),
          l = (1.22 - d) * rnd(8, 23);
        oval(
          c,
          x + dx * d + cos(k) * l * 0.5,
          y + dy * d + sin(k) * l * 0.5,
          l / 2,
          rnd(0.55, 1.85),
          pick([b, p, "#99a353", "#485424"]),
          k,
        );
      }
    }
    for (let i = 0; i < 20; i++) {
      const u = rnd(0.11, 1),
        y = 3 + u * 337,
        x = 72 + u * u * lean;
      twig(
        x,
        y,
        rnd(-1.26, -0.38) * (i % 2 ? 1 : -1) - (i % 2 ? 0 : PI),
        rnd(16, 64),
        pick(["#53662a", "#5d6526", p, "#495621"]),
      );
    }
    c.beginPath();
    c.moveTo(72, 0);
    c.quadraticCurveTo(72, 128, 72 + lean, 340);
    c.lineWidth = 3.7;
    c.strokeStyle = grad(c, 0, 340, "#a3a552", p, "#273615");
    c.stroke();
    if (rnd() < 0.67) {
      const x = rnd(17, 130),
        y = rnd(30, 116);
      c.beginPath();
      c.moveTo(72 + lean * 0.47, 222);
      c.quadraticCurveTo(x, y + 58, x, y);
      c.lineWidth = 2.3;
      c.strokeStyle = p;
      c.stroke();
      oval(c, x, y, 5, 8, p);
      oval(c, x - 1, y - 3, 3.7, 5, pick(["#c34671", "#bdca76", "#fff3ea"]));
    }
    return layer(c);
  }
  let ground: Pair,
    plants: Plant[] = [];
  function field() {
    seed = 573;
    plants = [];
    const g = surface(W + 100, 418);
    rect(
      g,
      0,
      51,
      W + 100,
      370,
      grad(g, 51, 367, "#a5ad61", "#75823d", "#4f5322", "#373914", "#1b210f"),
    );
    for (let i = 0; i < W * 2; i++) {
      const x = rnd(0, W + 100),
        h = rnd(4, 16) + 34 * pow(max(0, cos(x * 0.016 + 1)), 14) * rnd();
      line(
        g,
        x,
        60,
        x + rnd(-8, 8),
        60 - h,
        pick(["#96a05391", "#686c42b0", "#d6cc828e"]),
        rnd(0.5, 1.6),
      );
    }
    seed = 573;
    for (let i = 0; i < W * 6; i++) {
      let x = rnd(0, W + 100),
        y = rnd(56, 404),
        l = rnd(3, 26);
      line(
        g,
        x,
        y,
        x + rnd(-10, 11),
        y - l,
        pick(["#52521d99", "#b1b6529a", "#677332ad", "#eddf783d", "#23280173"]),
        rnd(0.6, 2),
      );
    }
    // Fine distant heads around the horizon.
    for (let i = 0; i < W * 0.82; i++) {
      const x = rnd(0, W + 100),
        y = rnd(62, 156);
      oval(
        g,
        x,
        y,
        rnd(2, 10),
        rnd(1, 4),
        pick(["#ff9bbb", "#fff4eb", "#ead6dc", "#b55087", "#c57d80"]),
      );
    }
    ground = layer(g);
    for (let row = 0; row < 4; row++) {
      let count = W * [0.34, 0.216, 0.114, 0.04][row];
      for (let i = 0; i < count; i++) {
        const x = rnd(-93, W + 93),
          u = x / W;
        const wave = sin(u * TAU * 3.15 - 1.1) * 22 + sin(u * TAU * 6.3 + 1.2) * 9;
        const depth = rnd(),
          peak = 524 - wave;
        const y =
          [peak + depth * 130, peak + 13 + depth * 185, peak + 61 + depth * 270, 723 + depth * 236][
            row
          ] + rnd(-21, 21);
        const dia = [rnd(18, 38), rnd(32, 56), rnd(46, 85), rnd(73, 127)][row];
        const tilt = clamp((y - 465) / 540 + rnd(-0.08, 0.51), 0.23, 1);
        const pink = rnd() + 0.29 * sin(u * TAU * 2.9 - 0.44) + 0.1 * cos(u * TAU * 4) > 0.425;
        const color = pink ? pick([1, 2, 2, 2, 3, 3]) : pick([0, 4, 4]);
        const head = heads[color][clamp(floor(tilt * 5), 0, 4) * 3 + floor(rnd(0, 3))];
        plants.push({
          x,
          y,
          dia,
          head,
          stem: pick(stalks),
          row,
          ph: rnd(0, TAU),
          rate: rnd(1.48, 2.8),
          rot: rnd(-0.62, 0.62),
          k: rnd(0.76, 1.27),
          lean: rnd(-0.36, 0.36),
          push: 0,
          vel: 0,
          shade: rnd(0.83, 1),
        });
      }
    }
    plants.sort((a, b) => a.row - b.row || a.y - b.y);
  }
  const waves: { x: number; y: number; birth: number }[] = [],
    petals: Petal[] = [];
  function gust(x: number, y: number) {
    soundtrack?.burst(x / W);
    waves.push({ x, y, birth: time });
    if (waves.length > 5) waves.shift();
    for (let i = 0; i < 13; i++) {
      petals.push({
        x: x + rnd(-66, 66),
        y: max(y, 539) + rnd(-20, 20),
        vx: rnd(-120, 184),
        vy: rnd(-303, -108),
        a: rnd(0, TAU),
        f: rnd(1.3, 4),
        r: rnd(4, 11),
        born: time,
        color: pick(["#fff9eb", "#ffb0cb", "#f97cb4"]),
      });
    }
    if (petals.length > 90) petals.splice(0, 13);
  }
  function drawField(t: number, dt: number) {
    paint(ctx, ground, t, -50 + cam.x * 10, 480 + cam.y * 4, W + 100, 428);
    const wind = time * 1.85;
    for (let flower of plants) {
      const { x, y, dia, ph, rate, k, row, lean, shade } = flower;
      const px = x + cam.x * (12 + row * 8),
        py = y + cam.y * (6 + row * 3);
      let dx = px - pointer.x,
        dy = py - pointer.y,
        d = dx * dx + dy * dy,
        force = 0;
      if (pointer.active && d < 70000) {
        force = exp(-d / 15700) * (clamp(dx / 60, -1, 1) * 66 + pointer.dx * 0.095);
      }
      for (const w of waves) {
        const dis = Math.hypot(px - w.x, py - w.y),
          age = time - w.birth;
        force += clamp((px - w.x) / 60, -1, 1) * 102 * exp(-(((dis - age * 440) / 84) ** 2) - age * 2.1);
      }
      flower.vel += ((force - flower.push) * 96 - flower.vel * 12) * dt;
      flower.push += flower.vel * dt;
      // A gust travels from left to right. Stems in each depth band respond at slightly different times.
      const phase = time * 1.06 - px * 0.0037 - row * 0.23;
      const breeze = pow(0.5 + 0.5 * sin(phase), 5);
      const sway =
        (sin(wind - px * 0.011 + py * 0.006) * 8 +
          sin(wind * 0.67 - px * 0.007) * 5 +
          sin(time * rate + ph) * 4.3 +
          breeze * (18 + 4 * sin(phase * 4 + ph))) *
        k;
      const off = (sway + flower.push) * (0.55 + row * 0.24),
        rise =
          off * off * 0.00164 +
          sin(time * rate + ph) * k * 2.3 +
          off * lean * 0.46 +
          2.3 * breeze * sin(time * 3 + ph);
      const ax = px + off,
        ay = py + rise;
      const len = dia * 4.4,
        sw = dia * 1.77,
        skew = lean - off / len;
      ctx.setTransform(scale, 0, scale * skew, scale, ax * scale, ay * scale);
      paint(ctx, flower.stem, t, -sw * 0.5, 0, sw, len);
      ctx.globalAlpha = shade;
      const angle =
          flower.rot + off * 0.006 + sin(time * rate + ph) * 0.075 + breeze * 0.058 * sin(time * 4 + ph),
        ca = cos(angle) * scale,
        sa = sin(angle) * scale;
      ctx.setTransform(ca, sa, -sa, ca, ax * scale, ay * scale);
      paint(ctx, flower.head, t, -dia / 2, -dia / 2, dia, dia);
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    rect(ctx, 0, 478, W, 422, grad(ctx, 478, 422, "#29122c00", "#25112714", "#100c2038", "#0c07157d"));
    ctx.globalAlpha = 0.8;
    rect(
      ctx,
      0,
      433,
      W,
      467,
      stops(ctx.createLinearGradient(0, 0, W, 0), [
        "#0c0a183d",
        "#fce1d008",
        "#10091d06",
        "#11072500",
        "#0c081532",
      ]),
    );
    ctx.globalAlpha = 1;
    for (const p of petals) {
      const life = time - p.born;
      p.x += dt * (p.vx + sin(p.a) * 26);
      p.y += dt * p.vy;
      p.vy += dt * 151;
      p.a += dt * p.f;
      ctx.globalAlpha = clamp((3.5 - life) * 1.8) * (1 - t * 0.45);
      oval(ctx, p.x, p.y, p.r, max(0.6, p.r * 0.58 * abs(cos(p.a * 1.35))), p.color, p.a);
    }
    ctx.globalAlpha = 1;
    while (petals.length && time - petals[0].born > 3.5) petals.shift();
    while (waves.length && time - waves[0].birth > 1.9) waves.shift();
  }
  function position(e: PointerEvent) {
    const bounds = screenCanvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = ((e.clientX - bounds.left) / bounds.width) * W,
      y = ((e.clientY - bounds.top) / bounds.height) * H;
    if (pointer.active && !paused && y > 490)
      soundtrack?.brush(x / W, Math.hypot(x - pointer.x, y - pointer.y));
    pointer.dx = pointer.active ? clamp(pointer.dx + (x - pointer.x) * 11, -720, 720) : 0;
    pointer.active = true;
    pointer.x = x;
    pointer.y = y;
    screenCanvas.style.cursor = y >= 410 && y < 530 ? "pointer" : "default";
  }
  screenCanvas.onpointermove = position;
  screenCanvas.onpointerleave = () => (pointer.active = false);
  screenCanvas.onpointercancel = () => (pointer.active = false);
  screenCanvas.onpointerdown = (e) => {
    screenCanvas.focus({ preventScroll: true });
    position(e);
    if (paused) {
      paused = false;
      trainStopped = false;
      if (pointer.y >= 410 && pointer.y < 530) return;
    }
    if (pointer.y >= 410 && pointer.y < 530) trainStopped = !trainStopped;
    else gust(pointer.x, pointer.y);
  };
  screenCanvas.onpointerup = (e) => {
    if (e.pointerType !== "mouse") pointer.active = false;
  };
  function layout() {
    const { width: innerWidth, height: innerHeight } = screenCanvas.getBoundingClientRect();
    if (!innerWidth || !innerHeight) return;
    W = H * min(6, innerWidth / innerHeight);
    scale = (min(devicePixelRatio || 1, 2304 / innerWidth, 1550 / innerHeight) * innerHeight) / H;
    screenCanvas.width = Math.max(1, Math.floor(W * scale));
    screenCanvas.height = Math.max(1, Math.floor(H * scale));
    field();
    needsPaint = true;
  }
  function draw(dt: number) {
    night += clamp(target - night, -dt * 1.24, dt * 1.24);
    const t = night * night * (3 - 2 * night);
    const gain = paused ? 0 : 1 - exp(-dt * 4.4);
    cam.x += ((pointer.active ? 1 - (2 * pointer.x) / W : 0) - cam.x) * gain;
    cam.y += ((pointer.active ? 1 - (2 * pointer.y) / H : 0) - cam.y) * gain;
    pointer.dx *= exp(-dt * 10);
    if (!paused) {
      time += dt;
      speed += ((trainStopped ? 0 : 1) - speed) * gain;
      travel = (travel + dt * 307 * speed) % (cars.length * pitch);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    soundtrack?.sync(time, speed, t, paused);
    drawSky(t);
    drawRail(t);
    drawField(t, paused ? 0 : dt);
  }
  let last = 0,
    needsPaint = true;
  function loop(now: number) {
    if (disposed) return;
    const delta = min(0.042, (now - last) * 0.001);
    last = now;
    if (!paused || night !== target || needsPaint) {
      draw(delta);
      needsPaint = false;
    }
    frame = requestAnimationFrame(loop);
  }
  function start() {
    if (disposed) return;
    makeSky();
    for (let i = 0; i < 4; i++) cars.push([carriage(i, false), carriage(i, true)]);
    for (let j = 0; j < 5; j++) {
      heads[j] = [];
      for (let i = 0; i < 15; i++)
        heads[j].push(blossom(j, 0.22 + floor(i / 3) * 0.177 + rnd(-0.04, 0.04)));
    }
    for (let i = 0; i < 19; i++) stalks.push(stalk());
    ready = true;
    night = target;
    layout();
    observer.observe(screenCanvas);
    frame = requestAnimationFrame(loop);
  }
  texture.onload = start;
  texture.src = SKY_TEXTURE;
  return {
    // Only create an audio context from an explicit button press.
    audio(part: AudioPart, enabled: boolean) {
      if (disposed) return false;
      try {
        if (!soundtrack) {
          const ac = new AudioContext();
          soundtrack = createSoundtrack(ac);
        }
        soundtrack.toggle(part, enabled, travel);
        soundtrack.sync(time, speed, night, paused);
        return true;
      } catch {
        return false;
      }
    },
    setMode(mode: CosmosMode) {
      target = mode === "dark" ? 1 : 0;
    },
    togglePause() {
      paused = !paused;
      needsPaint = true;
      soundtrack?.sync(time, speed, night, paused);
    },
    dispose() {
      disposed = true;
      soundtrack?.dispose();
      observer.disconnect();
      cancelAnimationFrame(frame);
      texture.onload = null;
      screenCanvas.onpointerdown =
        screenCanvas.onpointermove =
        screenCanvas.onpointerleave =
        screenCanvas.onpointercancel =
        screenCanvas.onpointerup =
          null;
    },
  };
}

// Original score and field sounds. All sources are synthesized locally at 24 kHz.
// Mix into circular buffers so that releases and room reflections cross the loop point.
const sampleRate = 24000;
const tau = 2 * Math.PI;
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
  // "Window Seat" • 16 bars, 6/8, dotted quarter = 40. One unit is an eighth note.
  // Bass, three inner voices and melody events [beat, MIDI note, accent].
  type Bar = [number, number, number, number, [number, number, number?][]];
  const bars: Bar[] = [
    [
      38,
      54,
      57,
      61,
      [
        [0, 69],
        [1, 73, 0.72],
        [2, 76],
        [4.5, 74, 0.84],
      ],
    ],
    [
      37,
      52,
      57,
      59,
      [
        [0, 73],
        [3, 69, 0.85],
        [5, 64, 0.58],
      ],
    ],
    [
      35,
      50,
      54,
      57,
      [
        [0, 66],
        [1, 69, 0.75],
        [2, 73],
        [4, 71, 0.8],
      ],
    ],
    [
      33,
      52,
      54,
      61,
      [
        [0, 69],
        [4, 66, 0.68],
        [5, 64, 0.63],
      ],
    ],
    [
      31,
      50,
      54,
      59,
      [
        [0, 62],
        [1, 66, 0.83],
        [2, 71],
        [4, 69, 0.8],
        [5, 71, 0.73],
      ],
    ],
    [
      30,
      50,
      57,
      61,
      [
        [0, 73],
        [2.5, 69, 0.78],
        [4, 66, 0.66],
      ],
    ],
    [
      28,
      50,
      55,
      59,
      [
        [0, 67],
        [2, 71, 0.82],
        [3, 74],
        [4.5, 76, 0.68],
      ],
    ],
    [
      33,
      52,
      55,
      61,
      [
        [0, 73],
        [3, 69, 0.76],
        [5, 71, 0.62],
      ],
    ],
    [
      38,
      54,
      57,
      61,
      [
        [0, 73],
        [1, 76, 0.8],
        [2, 81],
        [4, 78, 0.9],
      ],
    ],
    [
      37,
      52,
      57,
      61,
      [
        [0, 76],
        [2, 73, 0.61],
        [3, 71, 0.82],
        [5, 69, 0.58],
      ],
    ],
    [
      35,
      50,
      54,
      57,
      [
        [0, 66],
        [1, 69, 0.75],
        [2, 73],
        [3, 74, 0.87],
        [5, 78, 0.58],
      ],
    ],
    [
      33,
      52,
      54,
      61,
      [
        [0, 76],
        [2, 73, 0.84],
        [4, 69, 0.64],
      ],
    ],
    [
      31,
      50,
      54,
      59,
      [
        [0, 71],
        [2, 74, 0.9],
        [3, 78],
        [4.5, 76, 0.72],
      ],
    ],
    [
      30,
      50,
      57,
      61,
      [
        [0, 73],
        [2, 69, 0.86],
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
        [1, 69, 0.78],
        [2, 71],
        [3, 74, 0.85],
      ],
    ],
    [
      33,
      52,
      55,
      62,
      [
        [0, 69],
        [2, 67, 0.72],
        [3, 64, 0.68],
        [5, 66, 0.55],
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
function fieldSounds() {
  let seed = 736;
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const { sin, exp, pow } = Math;
  const rail = stereo(650 / 307),
    air = stereo(8),
    birds = stereo(19),
    crickets = stereo(6);
  // Shaped noise, with integer numbers of cycles for the steady wheel and wind tones.
  for (let channel = 0; channel < 2; channel++) {
    let rumble = 0,
      body = 0,
      airLow = 0,
      airHigh = 0;
    const bed = rail[channel],
      wind = air[channel];
    for (let i = 0; i < wind.length; i++) {
      const t = i / wind.length,
        white = noise();
      airLow += 0.025 * (white - airLow);
      airHigh += 0.24 * (white - airHigh);
      wind[i] =
        (0.6 + 0.19 * sin(tau * t + channel * 0.45) + 0.15 * sin(3 * tau * t)) *
        (airLow * 0.14 + airHigh * 0.017) *
        Math.min(1, t * 59, (1 - t) * 59);
    }
    for (let i = 0; i < bed.length; i++) {
      const t = i / bed.length,
        white = noise();
      rumble += 0.027 * (white - rumble);
      body += 0.15 * (white - body);
      bed[i] =
        (0.83 + 0.17 * sin(2 * tau * t)) *
        (0.19 * rumble +
          0.032 * body +
          0.022 * sin(tau * t * 132) +
          0.012 * sin(tau * t * 218 + channel * 0.3)) *
        Math.min(1, t * 92, (1 - t) * 92);
    }
  }
  const knock = renderVoice(
    0.31,
    (t) =>
      (1 - exp(-t * 1080)) *
      (0.57 * sin(tau * (103 * t + 0.52 * (1 - exp(-t * 35)))) * exp(-t * 22) +
        0.39 * sin(tau * 248 * t) * exp(-t * 39) +
        0.2 * sin(tau * 932 * t) * exp(-t * 47) +
        0.17 * sin(tau * 1514 * t) * exp(-t * 38) +
        0.7 * noise() * exp(-t * 105)),
  );
  for (const [pos, pan] of [
    [0, -0.23],
    [0.53, 0.25],
    [1.053, -0.24],
    [1.59, 0.21],
  ]) {
    mix(rail, knock, pos, 0.128, pan, 1 + noise() * 0.025);
    mix(rail, knock, pos + 0.132, 0.087, pan, 0.91 + noise() * 0.026);
  }
  const chirp = renderVoice(
    0.215,
    (t) =>
      sin((Math.PI * t) / 0.215) ** 2 *
      sin(tau * (1870 * t + 5330 * t * t - 20400 * t * t * t) + 0.19 * sin(137 * t)),
  );
  for (const pos of [0.45, 4.7, 10.9, 15.1]) {
    const pan = noise() * 0.74,
      oct = 0.98 + noise() * 0.21;
    mix(birds, chirp, pos, 0.023, pan, oct);
    mix(birds, chirp, pos + 0.21, 0.018, pan, oct * 0.91);
    if (pos < 9) mix(birds, chirp, pos + 0.48, 0.014, pan, oct * 1.06);
  }
  const trill = renderVoice(
    0.29,
    (t) => sin(tau * 3280 * t) * pow(0.5 - 0.5 * Math.cos(tau * 22 * t), 2) * sin((Math.PI * t) / 0.29),
  );
  for (let j = 0; j < 8; j++) {
    mix(crickets, trill, j * 0.75 + 0.04 * noise() + 0.05, 0.009, -0.57, 1 + noise() * 0.016);
    if (j % 3 !== 2) mix(crickets, trill, j * 0.75 + 0.38, 0.006, 0.62, 0.87);
  }
  let soft = 0,
    edge = 0;
  const rustle = renderVoice(0.55, (t) => {
    const w = noise();
    soft += 0.09 * (w - soft);
    edge += 0.48 * (w - edge);
    return (
      (edge - soft) *
      (0.73 + 0.15 * sin(83 * t) + 0.1 * sin(154 * t)) *
      (1 - exp(-t * 34)) *
      exp(-t * 6.7)
    );
  });
  const sparkle = renderVoice(
    2.2,
    (t) =>
      (1 - exp(-t * 126)) *
      (sin(tau * 880 * t) * exp(-t * 2.65) + 0.31 * sin(tau * 1761 * t) * exp(-t * 5.67)),
  );
  return { rail, air, birds, crickets, rustle, sparkle };
}

type AudioPart = "music" | "effects";
function createSoundtrack(ac: AudioContext) {
  const master = ac.createGain();
  master.gain.value = 0.86;
  master.connect(ac.destination);
  const gain = (parent: AudioNode) => {
    const node = ac.createGain();
    node.gain.value = 0;
    node.connect(parent);
    return node;
  };
  const music = gain(master),
    fx = gain(master);
  const tone = ac.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 5900;
  tone.Q.value = -2;
  tone.connect(music);
  const buffer = (data: Stereo | Float32Array) => {
    const channels = data instanceof Float32Array ? [data] : data;
    const b = ac.createBuffer(channels.length, channels[0].length, sampleRate);
    channels.forEach((samples, i) => b.getChannelData(i).set(samples));
    return b;
  };
  function loopSource(data: Stereo, out: AudioNode, offset = 0) {
    const node = ac.createBufferSource();
    node.buffer = buffer(data);
    node.loop = true;
    node.connect(out);
    node.start(0, offset);
    return node;
  }
  const rail = gain(fx),
    wind = gain(fx),
    day = gain(fx),
    dusk = gain(fx);
  let train: AudioBufferSourceNode | undefined, song: AudioBufferSourceNode | undefined;
  let leaves: AudioBuffer | undefined, bell: AudioBuffer | undefined;
  let musicOn = false,
    effectsOn = false,
    hidden = document.hidden,
    closed = false;
  let lastBrush = -1,
    lastBurst = -1,
    lastMix = -1,
    lastMeteor = -1,
    wasPaused = false;
  let sleep: ReturnType<typeof setTimeout> | undefined;
  const change = (param: AudioParam, v: number, s = 0.08) => param.setTargetAtTime(v, ac.currentTime, s);
  function transport() {
    clearTimeout(sleep);
    if (closed) return;
    const active = (musicOn || effectsOn) && !hidden;
    if (active && ac.state !== "running") void ac.resume().catch(() => {});
    change(master.gain, active ? 0.86 : 0, 0.038);
    change(music.gain, musicOn ? 1 : 0, 0.072);
    change(fx.gain, effectsOn ? 1 : 0, 0.065);
    if (!active)
      sleep = setTimeout(() => {
        if (!closed) void ac.suspend().catch(() => {});
      }, 240);
  }
  function visibility() {
    hidden = document.hidden;
    transport();
  }
  document.addEventListener("visibilitychange", visibility);
  function oneShot(
    sample: AudioBuffer | undefined,
    volume: number,
    rate: number,
    pan: number,
    delay = 0,
  ) {
    if (!sample || !effectsOn || hidden || closed) return;
    const sound = ac.createBufferSource(),
      level = ac.createGain(),
      stereoPan = ac.createStereoPanner();
    sound.buffer = sample;
    sound.playbackRate.value = rate;
    level.gain.value = volume;
    stereoPan.pan.value = Math.min(0.9, Math.max(-0.9, pan));
    sound.connect(level);
    level.connect(stereoPan);
    stereoPan.connect(fx);
    sound.onended = () => {
      sound.disconnect();
      level.disconnect();
      stereoPan.disconnect();
    };
    sound.start(ac.currentTime + delay);
  }
  return {
    toggle(part: AudioPart, enabled: boolean, travel: number) {
      if (part === "music") {
        musicOn = enabled;
        if (enabled && !song) song = loopSource(score(), tone);
      } else {
        effectsOn = enabled;
        if (enabled && !train) {
          const f = fieldSounds();
          train = loopSource(f.rail, rail, (travel % 650) / 307);
          loopSource(f.air, wind);
          loopSource(f.birds, day);
          loopSource(f.crickets, dusk);
          leaves = buffer(f.rustle);
          bell = buffer(f.sparkle);
        }
      }
      lastMix = -1;
      transport();
    },
    sync(t: number, speed: number, night: number, paused: boolean) {
      if (
        hidden ||
        closed ||
        (!effectsOn && !musicOn) ||
        (wasPaused === paused && ac.currentTime - lastMix < 0.04)
      )
        return;
      wasPaused = paused;
      lastMix = ac.currentTime;
      change(tone.frequency, 6200 - 4550 * night, 0.31);
      if (!train || !effectsOn) return;
      const v = paused ? 0 : speed;
      change(rail.gain, Math.sqrt(v) * 0.78, 0.065);
      change(train.playbackRate, Math.max(0.001, v), 0.042);
      change(wind.gain, 0.68 + 0.25 * Math.sin(t * 1.06 - 2.1), 0.29);
      change(day.gain, 1 - night, 0.24);
      change(dusk.gain, night, 0.24);
    },
    brush(x: number, delta: number) {
      if (delta < 1 || ac.currentTime - lastBrush < 0.095) return;
      lastBrush = ac.currentTime;
      oneShot(leaves, Math.min(0.127, 0.027 + delta * 0.0025), 0.76 + Math.random() * 0.36, x * 2 - 1);
    },
    burst(x: number) {
      if (ac.currentTime - lastBurst < 0.115) return;
      lastBurst = ac.currentTime;
      oneShot(leaves, 0.24, 0.68, x * 2 - 1);
      oneShot(leaves, 0.135, 1.14, x * 2 - 1, 0.102);
    },
    meteor(pass: number) {
      if (pass === lastMeteor) return;
      lastMeteor = pass;
      oneShot(bell, 0.021, 1.5, -0.28);
      oneShot(bell, 0.016, 2, -0.59, 0.154);
    },
    dispose() {
      closed = true;
      document.removeEventListener("visibilitychange", visibility);
      clearTimeout(sleep);
      if (ac.state !== "closed") void ac.close().catch(() => {});
    },
  };
}

// Crop of the sky from the supplied recording. No remote requests or video playback.
const SKY_TEXTURE =
  "data:image/jpeg;base64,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";

