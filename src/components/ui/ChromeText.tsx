"use client";

import { useEffect, useRef } from "react";

// Build a soft height map from the glyphs, then light its surface normals.
function paintChrome(canvas: HTMLCanvasElement, word: string) {
  const width = Math.min(2300, Math.max(900, Math.round(canvas.clientWidth * (window.devicePixelRatio || 1.5))));
  const height = Math.round(width * 0.245);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  function setType(size: number) {
    if (!ctx) return;
    ctx.font = "400 " + size + 'px "Helvetica Neue", Arial, sans-serif';
    ctx.letterSpacing = -size * 0.052 + "px";
  }
  setType(300);
  const initial = ctx.measureText(word);
  const size = Math.min(
    (294 * width) / (initial.actualBoundingBoxLeft + initial.actualBoundingBoxRight),
    (288 * height) / (initial.actualBoundingBoxAscent + initial.actualBoundingBoxDescent),
  );
  setType(size);
  const m = ctx.measureText(word);
  ctx.fillText(
    word,
    (width + m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    (height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
  );
  const result = ctx.getImageData(0, 0, width, height);
  const pixels = result.data;
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const surface = layer.getContext("2d")!;
  function blur(radius: number) {
    surface.clearRect(0, 0, width, height);
    if ("filter" in surface) {
      surface.filter = "blur(" + radius + "px)";
      surface.drawImage(canvas, 0, 0);
    } else {
      const c = layer.getContext("2d")!;
      c.shadowColor = "black";
      c.shadowBlur = radius * 2;
      c.shadowOffsetX = width;
      c.drawImage(canvas, -width, 0);
    }
    return surface.getImageData(0, 0, width, height).data;
  }
  const broad = blur(size * 0.032),
    rim = blur(size * 0.006);
  const step = Math.max(1, Math.round(size * 0.004));
  const ramp = [36, 79, 152, 221, 255, 245, 198, 132, 56, 21, 16, 25, 94, 226, 255, 165, 65, 36];
  // Cache the bevels once. During playback only the light field changes.
  let count = 0;
  for (let a = 3; a < pixels.length; a += 4) if (pixels[a]) count++;
  const indices = new Uint32Array(count),
    phase = new Float32Array(count);
  const edgeGain = new Float32Array(count),
    edgeLight = new Float32Array(count);
  const offsets = new Uint32Array(width + 1);
  let n = 0;
  for (let x = step; x < width - step; x++) {
    offsets[x] = n;
    for (let y = step; y < height - step; y++) {
      const i = 4 * (y * width + x),
        a = i + 3;
      if (!pixels[a]) continue;
      const slope = (d: number) =>
        ((broad[a - d] - broad[a + d] + 0.11 * (rim[a - d] - rim[a + d])) * size) / (6400 * step);
      const nx = slope(step * 4),
        ny = slope(step * width * 4);
      const u = x / size,
        v = y / size;
      const wave = 0.12 * Math.sin(6 * u + 3 * v) + 0.055 * Math.cos(13 * u - 5 * v);
      const angle = 0.52 * v + 0.39 * ny + nx * (0.18 + 0.15 * Math.cos(7 * u + v)) + wave + 0.16;
      const edge = Math.max(0, 1 - rim[a] / 245);
      indices[n] = i;
      phase[n] = angle;
      edgeGain[n] = 1 - edge;
      edgeLight[n] = edge * (ny < 0 ? 310 : 156);
      n++;
    }
  }
  offsets[width - step] = n;
  return (time: number, px: number, py: number, hover: number, pulse: number) => {
    const sweep = (time % 6) / 4.5 - 0.18;
    for (let x = step; x < width - step; x++) {
      const u = x / width;
      const dx = u - px;
      const focus = hover * Math.exp(-48 * dx * dx);
      const glint = Math.exp(-320 * (u - sweep) ** 2);
      const flow =
        0.15 * Math.sin(8 * u - time * 1.22) +
        0.08 * Math.cos(17 * u + time * 0.82) +
        0.045 * Math.sin(29 * u - time * 1.8) +
        glint * 0.052;
      const ripple = 0.13 * Math.sin(54 * Math.abs(dx) - pulse * 9) * Math.exp(-2 * pulse - 5 * Math.abs(dx));
      const shift = flow + ripple + focus * (py - 0.5) * 0.6;
      const tilt = 0.085 * Math.cos(11 * u - time) + focus * dx * 2;
      for (let k = offsets[x]; k < offsets[x + 1]; k++) {
        const i = indices[k];
        const angle = phase[k] * (1 + tilt) + shift;
        const t = (angle - Math.floor(angle)) * (ramp.length - 1);
        const j = Math.floor(t);
        const light = ramp[j] + (ramp[j + 1] - ramp[j]) * (t - j);
        const value = light * edgeGain[k] + edgeLight[k] + glint * 63 + focus * 32;
        pixels[i] = value * 0.965;
        pixels[i + 1] = value;
        pixels[i + 2] = value * 1.035 + 5 + focus * 10;
      }
    }
    ctx.putImageData(result, 0, 0);
  };
}

function animateChrome(canvas: HTMLCanvasElement, word: string) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Built when the word first comes near the screen, so one further down costs nothing until then.
  let draw: ReturnType<typeof paintChrome>,
    visible = false,
    frame = 0,
    last = 0,
    time = 0;
  let px = 0.5,
    py = 0.5,
    tx = 0.5,
    ty = 0.5,
    strength = 0,
    target = 0,
    pulse = 10;
  function move(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    tx = (e.clientX - rect.left) / rect.width;
    ty = (e.clientY - rect.top) / rect.height;
    target = 1;
  }
  function press(e: PointerEvent) {
    move(e);
    px = tx;
    py = ty;
    pulse = 0;
  }
  function leave() {
    target = 0;
  }
  function tick(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    // The slow drift is just as smooth at 30 frames a second. The cursor gets the full rate.
    if (dt >= (target || strength > 0.01 || pulse < 2 ? 1 / 65 : 1 / 33)) {
      last = now;
      time += dt;
      pulse += dt;
      const blend = 1 - Math.exp(-dt * 10);
      px += (tx - px) * blend;
      py += (ty - py) * blend;
      strength += (target - strength) * blend;
      draw?.(time, px, py, strength, pulse);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    draw ??= paintChrome(canvas, word);
    if (reduced.matches) draw?.(0, 0.5, 0.5, 0, 10);
    else frame = requestAnimationFrame(tick);
  }
  let width = canvas.clientWidth;
  const size = new ResizeObserver(() => {
    if (width === canvas.clientWidth) return;
    width = canvas.clientWidth;
    draw = undefined;
    sync();
  });
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }, { rootMargin: "200px" });
  size.observe(canvas);
  view.observe(canvas);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointercancel", leave);
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
    view.disconnect();
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerdown", press);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("pointercancel", leave);
    reduced.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
  };
}

/** A word in live 3D chrome. It ripples under the cursor and sizes to its box. */
export default function ChromeText({ word, className }: { word: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? animateChrome(ref.current, word) : undefined), [word]);
  return (
    <canvas ref={ref} role="img" aria-label={word} width="1000" height="245" className={className}>
      {word}
    </canvas>
  );
}
