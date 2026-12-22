"use client";
import * as React from "react";

/**
 * Night City — a black-and-white skyline at night: shifting office lights,
 * blinking spires, a few stars and the odd shooting star. Pure canvas 2D.
 *
 * Drawn at 736×650 and scaled to the box, so give it a width and it keeps its
 * own aspect ratio. Pass `paused` to hold it on a still frame; it also holds
 * still under prefers-reduced-motion.
 */
export default function NightCity({ className, paused = false }: { className?: string; paused?: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => mount(ref.current!, paused), [paused]);
  return (
    <canvas
      ref={ref}
      className={className}
      role="img"
      aria-label="A black and white city at night with shifting office lights and blinking spires"
      style={{ display: "block", width: "100%", aspectRatio: "736 / 650", background: "#000" }}
    />
  );
}

function mount(canvas: HTMLCanvasElement, paused: boolean) {
  const ctx = canvas.getContext("2d")!;
  let seed = 808;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

  type Lamp = { path: Path2D; level: number; phase: number; period: number; on: number };
  const blocks: { body: Path2D; lights: Lamp[] }[] = [];
  const masts: number[][] = [];

  function tower(
    x: number,
    y: number,
    w: number,
    dx: number,
    dy: number,
    fill = 0.8,
    rise = 0,
    corner = 0.5,
    style = 0,
    spire = 0,
  ) {
    const body = new Path2D(),
      lights: Lamp[] = [];
    blocks.push({ body, lights });
    const mid = x + w * corner;
    body.moveTo(x - 1, 630);
    body.lineTo(x - 1, y + rise - 4);
    body.lineTo(mid, y - 4);
    body.lineTo(x + w + 1, y + rise - 4);
    body.lineTo(x + w + 1, 630);
    body.closePath();
    if (spire) masts.push([mid, y - 9, spire]);

    function face(a: number, b: number, slope: number, base: number) {
      const cols = Math.max(1, Math.round((b - a) / dx)),
        pitch = (b - a) / cols;
      for (let row = 0; row * dy + y < 580; row++) {
        const floor = row * dy + y;
        const dark = rand() < (dy > 13 ? 0.02 : 0.095);
        const bank = rand();
        for (let col = 0; col < cols; col++) {
          const left = a + pitch * col + 0.45;
          const top = floor + base + slope * (left - a);
          const fade = Math.min(1, Math.max(0, (594 - top) / 135));
          if (rand() > fade || (style === 2 && row % 6 === 5)) continue;
          const width = style === 1 ? pitch - 0.88 : pitch * (style === 2 ? 0.85 : 0.34 + rand() * 0.22);
          const h = dy * (style === 3 ? 0.74 : style === 1 ? 0.39 : (dy > 13 ? 0.24 : 0.39) + rand() * 0.14);
          const p = new Path2D();
          p.moveTo(left, top);
          p.lineTo(left + width, top + slope * width);
          p.lineTo(left + width, top + slope * width + h);
          p.lineTo(left, top + h);
          p.closePath();
          const fixed = style === 1 || rand() < 0.61;
          const lit = style === 1 || (!dark && (style === 2 ? bank : rand()) < fill);
          if (fixed && !lit) continue;
          lights.push({
            path: p,
            level: fade * (style === 1 ? 1 : 0.68 + 0.32 * rand()),
            phase: rand(),
            period: fixed ? 0 : 4 + rand() * 13,
            on: dark ? 0.15 : fill,
          });
        }
      }
    }

    if (rise) {
      face(x, mid - 1, -rise / (mid - x), rise);
      face(mid + 1, x + w, rise / (x + w - mid), 0);
    } else face(x, x + w, 0, 0);
  }

  // Distant streets and rooftop details
  for (let x = 18; x < 720; ) {
    const w = 11 + rand() * 17;
    tower(x, 205 + 80 * rand() + Math.abs(x - 367) * 0.15, w, 3.6, 6, 0.7);
    x += w + 3;
  }
  tower(26, 228, 18, 3, 5, 0.85);
  tower(74, 226, 16, 4, 5);
  tower(104, 206, 30, 3, 6.5, 0.96, 0, 0.5, 2);
  tower(221, 211, 15, 4, 6);
  tower(242, 206, 33, 4, 8, 0.9);
  tower(287, 183, 33, 8, 8, 0.42);
  tower(409, 175, 33, 3.6, 4.5, 0.88);
  tower(443, 230, 20, 5, 5, 0.85, 0, 0.5, 0, 13);
  tower(575, 213, 19, 3, 5, 0.92, 0, 0.5, 2);
  tower(604, 192, 42, 4.5, 6, 0.9, 10, 0.62);
  tower(650, 272, 16, 4, 8);
  tower(684, 272, 13, 3, 5);
  tower(704, 298, 18, 5, 12);
  // Crown, spires and stepped wings
  tower(168, 154, 45, 36, 6.6, 1, 8, 0.65, 1, 31);
  tower(328, 126, 57, 3.9, 9.5, 0.95, 14, 0.5, 3, 49);
  tower(325, 261, 28, 4.3, 10, 0.72);
  tower(353, 258, 29, 3.5, 5, 0.92);
  tower(389, 242, 14, 7, 12);
  tower(17, 311, 16, 4, 6);
  tower(47, 275, 24, 4, 6);
  tower(71, 289, 21, 4, 8);
  tower(95, 350, 42, 10, 12, 0.43);
  tower(140, 273, 54, 3.7, 9, 0.98, 0, 0.5, 2);
  tower(195, 276, 44, 5, 8, 0.9, 0, 0.5, 2);
  tower(241, 289, 36, 5, 8);
  tower(280, 312, 48, 5, 8, 0.82, 18, 0.55);
  tower(350, 326, 38, 5, 11, 0.87, 12, 0.32, 3);
  tower(405, 295, 27, 5, 7, 0.69);
  tower(434, 329, 30, 4, 6, 0.9, 0, 0.5, 2);
  tower(473, 210, 97, 7, 16, 0.92, 31, 0.51);
  tower(575, 367, 26, 4, 10);
  tower(605, 338, 25, 5, 7);
  tower(659, 315, 14, 6, 9);
  tower(687, 321, 18, 8, 13, 0.6);
  tower(149, 344, 43, 8, 10, 0.56);
  tower(198, 316, 25, 4, 10, 0.94, 0, 0.5, 2);
  tower(239, 350, 35, 8, 7, 0.62);
  tower(222, 401, 27, 4, 11, 0.96, 0, 0.5, 3);
  tower(285, 350, 55, 6, 9, 0.78, 16, 0.44);
  tower(397, 379, 31, 8, 10, 0.54);
  tower(622, 444, 64, 5, 12, 0.82);
  for (let x = 19; x < 710; ) {
    const w = 14 + rand() * 27;
    tower(x, 468 + rand() * 39, w, 5 + rand() * 5, 9, 0.35);
    x += w + 2;
  }

  const stars = Array.from({ length: 44 }, () => [rand() * 736, rand() * 172, rand() * 6]);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    last = -100;

  function draw(ms: number) {
    const moving = !paused && !motion.matches;
    if (moving) frame = requestAnimationFrame(draw);
    if (ms - last < 32) return;
    last = ms;
    const t = moving ? ms / 1000 : 0;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 736, 650);
    ctx.fillStyle = "#fff";
    for (const [x, y, p] of stars) {
      ctx.globalAlpha = 0.12 + 0.11 * Math.sin(t * 1.3 + p);
      ctx.fillRect(x, y, 0.85, 0.85);
    }
    const u = (t + 1) % 13;
    if (u < 1.5) {
      const x = 612 - u * 123,
        y = 36 + u * 61;
      const tail = ctx.createLinearGradient(x, y, x + 61, y - 30);
      tail.addColorStop(0, "white");
      tail.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.75 * Math.sin((Math.PI * u) / 1.5);
      ctx.strokeStyle = tail;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 61, y - 30);
      ctx.stroke();
    }
    for (const { body, lights } of blocks) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000";
      ctx.fill(body);
      ctx.fillStyle = "#fff";
      for (const l of lights) {
        let a = l.level;
        if (l.period) {
          const q = (t / l.period + l.phase) % 1;
          if (q >= l.on) continue;
          a = Math.min(1, Math.min(q, l.on - q) * l.period * 6);
        }
        ctx.globalAlpha = a;
        ctx.fill(l.path);
      }
    }
    ctx.globalAlpha = 1;
    for (const [x, y, h] of masts) {
      ctx.beginPath();
      ctx.moveTo(x - 13, y + 10);
      ctx.lineTo(x - 0.65, y);
      ctx.lineTo(x, y - h);
      ctx.lineTo(x + 0.65, y);
      ctx.lineTo(x + 13, y + 10);
      ctx.lineTo(x, y + 2);
      ctx.fill();
      const pulse = Math.pow(Math.max(0, Math.cos(t * 2.9 + x)), 10);
      ctx.globalAlpha = 0.15 + 0.85 * pulse;
      ctx.shadowColor = "white";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.arc(x, y - h, 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  function restart() {
    cancelAnimationFrame(frame);
    const scale = Math.min(3, Math.max(1.5, (canvas.clientWidth * devicePixelRatio) / 736));
    canvas.width = Math.round(736 * scale);
    canvas.height = Math.round(650 * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    last = -100;
    draw(performance.now());
  }

  const observer = new ResizeObserver(restart);
  observer.observe(canvas);
  motion.addEventListener("change", restart);
  restart();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    motion.removeEventListener("change", restart);
  };
}
