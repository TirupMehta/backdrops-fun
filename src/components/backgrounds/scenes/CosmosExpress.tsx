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
  "data:image/avif;base64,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";

