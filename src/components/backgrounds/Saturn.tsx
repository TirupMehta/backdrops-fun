"use client";
import { useEffect, useRef, type CSSProperties } from "react";

/**
 * Saturn — a ringed planet seen edge-on over a star field. The rings are
 * thousands of grains marched along nested curves and lit additively; the
 * cursor paints colour into whatever it passes over, and the stars warm up
 * near it. Shooting stars cross the open sky now and then.
 *
 * Place <Saturn /> inside a positioned hero with a defined height.
 * With no positioned ancestor it fills the viewport.
 *
 * Pauses off-screen, and holds a still frame under prefers-reduced-motion.
 */
export default function Saturn({ className, style }: { className?: string; style?: CSSProperties }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (host.current) return mountSaturn(host.current);
  }, []);
  return (
    <div
      ref={host}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        background: "#030303",
        ...style,
      }}
    />
  );
}

function mountSaturn(main: HTMLDivElement) {
  const scene = document.createElement("div");
  scene.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#030303";
  function layer() {
    const c = document.createElement("canvas");
    c.style.cssText = "position:absolute;top:0;left:0;display:block;max-width:none;max-height:none";
    scene.appendChild(c);
    return c;
  }
  const sky = layer(),
    ring = layer(),
    fx = layer();
  ring.style.transformOrigin = "55.3% 9%";
  ring.style.transform = "scale(1.007) translateY(-1px)";
  const shade = document.createElement("div");
  shade.style.cssText = "position:absolute;inset:0";
  scene.appendChild(shade);
  main.appendChild(scene);

  const palette = [
    "#ff606e",
    "#ff9865",
    "#ffe267",
    "#aeff67",
    "#58f5bf",
    "#5cdffc",
    "#6298ff",
    "#9b77ff",
    "#df75ff",
    "#ff79bb",
  ];
  const desktop =
      "linear-gradient(180deg,transparent 40%,#03030324 55%,#030303a8 78%,#030303fa 100%),radial-gradient(ellipse 35% 34% at 89% 88%,#030303bc,transparent)",
    mobile = "linear-gradient(transparent 40%,#0303039c 59%,#030303f5 93%)";
  const TAU = 2 * Math.PI,
    { sin, cos, sqrt, abs, pow, exp, hypot, max, min } = Math;
  let seed = 52;
  function rnd() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const clamp = (t: number) => min(1, max(0, t));
  const mono = (v: number, a = 1) => "rgba(" + [v, v, v, a].join(",") + ")";
  function fit(c: HTMLCanvasElement, w: number, h: number, ratio: number) {
    c.width = Math.round(w * ratio);
    c.height = Math.round(h * ratio);
    c.style.width = w + "px";
    c.style.height = h + "px";
    const g = c.getContext("2d")!;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    return g;
  }
  function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  function halo(g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, col);
    f.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  let W = 0,
    H = 0,
    lift = 0,
    span = 0,
    tip = 0,
    scale = 0,
    rw = 0,
    rh = 0;
  let ctx: CanvasRenderingContext2D, renderer: CanvasRenderingContext2D, frame: ImageData;
  let pixels: Uint32Array, base: Float32Array, light: Float32Array;
  let rows: {
    r: number;
    grains: Float32Array;
    speed: number;
    brightness: number;
    loose?: boolean;
  }[] = [];
  let stars: { x: number; y: number; r: number; color: string }[] = [];
  let glints: {
    x: number;
    y: number;
    r: number;
    freq: number;
    phase: number;
    brightness: number;
  }[] = [];
  let showers: {
    start: number;
    x: number;
    y: number;
    len: number;
    slope: number;
    duration: number;
  }[] = [];
  let trail: { x: number; y: number; age: number; heat: number }[] = [];
  const colors: number[] = [];
  let time = 0,
    nextShot = 1.15,
    raf = 0,
    last = 0,
    brush = 0;
  let active = false,
    mx = 0,
    my = 0,
    stamp = 0,
    cursorTime = 0;
  const reduce = matchMedia("(prefers-reduced-motion:reduce)");

  function build() {
    W = main.clientWidth;
    H = main.clientHeight;
    if (!W || !H) {
      cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    shade.style.background = W <= 680 || H >= W ? mobile : desktop;
    const portrait = H > W;
    span = max(W, min(W * 2.45, H * 1.43));
    tip = W * (portrait ? 0.412 : 0.533);
    lift = portrait ? 0.124 : 0.076;
    const ratio = min(window.devicePixelRatio || 1, 2, Math.sqrt(4400000 / (W * H)));
    const g = fit(sky, W, H, ratio);
    ctx = fit(fx, W, H, min(ratio, 1.65));
    const height = min(H, span * (0.564 + lift));

    renderer = fit(ring, W, height, min(2.15, 1880 / span));
    rw = ring.width;
    rh = ring.height;
    scale = (span * rw) / W;
    frame = renderer.createImageData(rw, rh);
    pixels = new Uint32Array(frame.data.buffer);
    base = new Float32Array(rw * rh);
    light = new Float32Array(base.length);
    brush = max(76, min(W * 0.114, 220));
    rows = [];
    stars = [];
    glints = [];
    showers = [];
    trail = [];
    nextShot = time + 1.15;
    seed = 307;
    g.fillStyle = "#030303";
    g.fillRect(0, 0, W, H);
    halo(g, tip, (0.048 + lift) * span, span * 0.4, mono(53, 0.36));
    halo(g, W * 0.18, H * 0.5, W * 0.54, mono(23, 0.42));
    for (let i = 0; i < (W * H) / 390; i++) {
      const x = W * rnd(),
        y = rnd() * H * 1.14;
      const r = 0.25 + pow(rnd(), 6) * 1.03;
      let alpha = (0.06 + rnd() * 0.55) * (x < W * 0.47 && y > H * 0.36 ? 0.43 : 1);
      if (rnd() < 0.026) halo(g, x, y, r * 6, mono(225, 0.18));
      if (y > 0 && y < H && rnd() < 0.13) {
        glints.push({
          x,
          y,
          r: 0.48 + rnd() * 0.97,
          freq: 1.05 + 1.85 * rnd(),
          phase: rnd() * TAU,
          brightness: 0.35 + rnd() * 0.65,
        });
        alpha *= 0.32;
      }
      dot(g, x, y, r, mono(255, alpha));
      stars.push({ x, y, r, color: palette[Math.floor(rnd() * palette.length)] });
    }
    // Inner lip, illuminated dust and the dark vertical inside face.
    // Coordinates are measured relative to the left turn of the reference arc.
    const gap = 0.099,
      slope = 0.307;
    for (let i = 0; i < rw; i++) {
      const x = i / scale,
        u = x - tip / span,
        center = 0.049 + slope * u;
      const top = center - gap * sqrt(max(0, u)),
        floor = top + 0.034;
      const peak = exp(-abs(u) * 15);
      for (let j = 0; j < rh; j++) {
        const y = j / scale - lift,
          z = y - center,
          f = z * z - gap * gap * u;
        const dist = f / sqrt((0.614 * z + gap * gap) ** 2 + 4 * z * z + 1e-10);
        const edge = abs(dist);
        let value = 0;
        if (f >= 0) {
          const wash = exp(-edge * 15);
          const fade = clamp((0.082 - u) * 7 + z * 16 + clamp(u * 20) * clamp(z * 18) * 3.4);
          value =
            ((42 + 8 * peak) * wash + 29 * exp(-edge * 108)) * fade + (1 - fade) * 22 * exp(-edge * 132);
          value *= 0.74 + 0.42 * rnd();
        } else if (y < floor) {
          const t = (y - top) / 0.034;
          const grid = sin(1640 * x + 54 * t) * sin(64 * t + 11 * x);
          value = (10 + 19 * rnd() + 9 * grid) * (0.72 + 0.28 * t);
          value += 155 * exp(-abs(y - floor) * scale * 0.75);
        }
        value += (f >= 0 ? 42 : 19) * exp(-edge * scale * 0.32) * (1 + peak);
        value += 146 * exp(-edge * edge * scale * scale * 0.91);
        base[j * rw + i] = value * clamp((0.558 - y) / 0.15);
      }
    }
    // Each lane is a nested curve. Advance the grains along it, keeping the
    // track still. Wider spacing in front gives the near field its foreshortening.
    for (let lane = 0; lane < 177; lane++) {
      const t = lane / 176,
        r = 0.476 * pow(t, 1.32);
      const spacing = 0.00232 + 0.0029 * t * t;
      const count = Math.ceil(1.96 / spacing);
      const grains = new Float32Array(count * 4);
      const band =
        (0.73 + 0.37 * rnd()) * (0.95 + 0.14 * sin(78 * r) + 0.17 * cos(315 * r) + 0.08 * sin(900 * r));
      const offset = rnd(),
        skip = 0.02 + 0.36 * t * t;
      for (let i = 0; i < count; i++) {
        const k = 4 * i;
        grains[k] = ((i + offset + (rnd() - 0.5) * 0.17) / count) * 1.96;
        grains[k + 1] = (rnd() - 0.5) * (0.00066 + 0.00096 * t);
        grains[k + 2] = (rnd() < skip ? 0 : 0.3 + pow(rnd(), 1.7) * 1.13) * band;
        grains[k + 3] = Math.floor(rnd() * palette.length);
      }
      rows.push({
        r,
        grains,
        speed: 0.0275 + 0.006 * t + 0.002 * sin(17 * t),
        brightness: (0.99 + 0.73 * exp(-r * 19)) * clamp((0.47 - r) * 6.8),
      });
    }
    // A thin layer of loose ice grains catches light above the far edge.
    for (let lane = 0; lane < 80; lane++) {
      const grains = new Float32Array(280 * 4);
      for (let i = 0; i < grains.length; i += 4) {
        grains[i] = rnd() * 1.96;
        grains[i + 1] = (rnd() - 0.81) * rnd() * 0.034;
        grains[i + 2] = 0.22 + 1.6 * rnd();
        grains[i + 3] = Math.floor(rnd() * palette.length);
      }
      rows.push({
        r: pow(rnd(), 2) * 0.45,
        grains,
        speed: 0.034 + 0.009 * rnd(),
        brightness: 1,
        loose: true,
      });
    }
    last = 0;
    request();
  }

  function deposit(index: number, x: number, y: number, power: number) {
    const top = power * (1 - y),
      bottom = power * y;
    light[index] += top * (1 - x);
    light[index + 1] += top * x;
    light[index + rw] += bottom * (1 - x);
    light[index + rw + 1] += bottom * x;
  }

  function paintRings() {
    light.set(base);
    colors.length = 0;
    const ox = (tip * rw) / W;
    const unit = scale / 1500;
    const factor = unit * unit;
    const colorOn = trail.length > 0;
    const cutoff = (brush * rw) / W,
      cut2 = cutoff * cutoff;
    let minX = rw,
      maxX = 0,
      minY = rh,
      maxY = 0;
    for (const h of trail) {
      minX = min(minX, h.x - cutoff);
      maxX = max(maxX, h.x + cutoff);
      minY = min(minY, h.y - cutoff);
      maxY = max(maxY, h.y + cutoff);
    }
    for (const row of rows) {
      const r = row.r,
        grains = row.grains,
        rate = (time * row.speed) % 1.96;
      const bend = 0.099 + 0.49 * r,
        cy = 0.049 - 0.18 * r;
      const fade = row.brightness,
        loose = row.loose;
      for (let k = 0; k < grains.length; k += 4) {
        if (!grains[k + 2]) continue;
        let s = grains[k] - rate;
        if (s < 0) s += 1.96;
        s -= 0.835;
        const u = s * s - r;
        const x = ox + scale * u;
        if (x < -7 || x >= rw + 7) continue;
        const h = cy + 0.307 * s * s + bend * s + grains[k + 1];
        const y = (h + lift) * scale;
        if (y < -6 || y >= rh - 8) continue;
        if (loose && s > 0.14) continue;
        const near = clamp((s + 0.1) * 3.8);
        const opacity = loose
          ? clamp((0.17 - s) * 4) * clamp(1.1 - r * 3)
          : fade * (0.22 + 0.78 * near) * (0.51 + 0.49 * clamp(abs(s) * 4));
        const power = grains[k + 2] * opacity * clamp((0.547 - h) * 6.3) * clamp((s + 0.835) * 19);
        if (power < 0.01) continue;
        const a = loose ? 0 : (0.58 + 2.8 * r) * unit;
        const vx = a * 2 * s,
          vy = a * (0.614 * s + bend);
        const energy = power * factor * (loose ? 95 : 145);
        // Small elongated points are sampled along the local tangent.
        const slices = loose ? 1 : r > 0.226 ? 5 : 3;
        for (let l = 0; l < slices; l++) {
          const t = loose ? 0 : (2 * l) / (slices - 1) - 1;
          const px = x + vx * t,
            py = y + vy * t;
          const ix = px | 0,
            iy = py | 0;
          if (ix < 2 || ix >= rw - 3 || iy < 2) continue;
          const e = energy * (loose ? 1 : (1 - 0.38 * t * t) * 0.74),
            idx = iy * rw + ix;
          const dx = px - ix,
            dy = py - iy;
          if (loose) {
            deposit(idx, dx, dy, e);
            continue;
          }
          const spread = 0.13 + 0.3 * r;
          deposit(idx, dx, dy, e * (1 - 2 * spread));
          deposit(idx + rw, dx, dy, e * spread);
          deposit(idx - rw, dx, dy, e * spread);
        }
        if (colorOn && x > minX && x < maxX && y > minY && y < maxY) {
          let strength = 0;
          for (let t = trail.length - 1; t >= 0; t--) {
            const h = trail[t],
              dx = x - h.x,
              dy = y - h.y;
            const f = (1 - (dx * dx + dy * dy) / cut2) * h.heat;
            if (f > strength) strength = f;
          }
          if (strength > 0.04)
            colors.push(
              x,
              y,
              grains[k + 3],
              clamp(strength * 1.32) * min(1, power * 1.53),
              loose ? 0.72 : 1.2 + r * 1.6,
            );
        }
      }
    }
    // Monochrome additive light over the star field.
    for (let i = 0; i < light.length; i++) {
      const v = min(255, light[i] + 0.5) | 0;
      pixels[i] = v ? (v << 24) | 0xffffff : 0;
    }
    renderer.putImageData(frame, 0, 0);
  }

  function starfield() {
    ctx.fillStyle = "#ffffff";
    for (const g of glints) {
      const f = 0.5 + 0.5 * sin(time * g.freq + g.phase);
      const power = f * f * f * g.brightness;
      ctx.globalAlpha = 0.06 + 0.92 * power;
      dot(ctx, g.x, g.y, g.r * (0.58 + 0.54 * f), "#ffffff");
      if (power > 0.58 && g.r > 1.12) {
        ctx.globalAlpha = (power - 0.58) * 0.37;
        halo(ctx, g.x, g.y, g.r * 5, "#ffffff");
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = (power - 0.58) * 0.89;
        ctx.fillRect(g.x - 0.39, g.y - g.r * 2.7, 0.78, g.r * 5.4);
        ctx.fillRect(g.x - g.r * 2.7, g.y - 0.39, g.r * 5.4, 0.78);
      }
    }
    // Short, tapered streaks cross only the open sky.
    if (time >= nextShot) {
      const small = H > W;
      const x = W * (small ? 0.2 + rnd() * 0.14 : 0.15 + rnd() * 0.1);
      const y = H * (0.083 + rnd() * 0.12);
      const len = min(x + W * 0.04, W * (0.21 + rnd() * 0.12), 0.41 * H);
      showers.push({
        start: time,
        x,
        y,
        len,
        slope: 0.29 + rnd() * 0.27,
        duration: 0.89 + rnd() * 0.41,
      });
      nextShot = time + 3.6 + 3.1 * rnd();
    }
    for (let i = showers.length - 1; i >= 0; i--) {
      const m = showers[i],
        p = (time - m.start) / m.duration;
      if (p >= 1) {
        showers.splice(i, 1);
        continue;
      }
      const x = m.x - m.len * p,
        y = m.y + m.len * p * m.slope;
      const tail = min(0.37, p) * m.len;
      const power = pow(sin(p * Math.PI), 0.79);
      const thickness = min(1.3, max(0.78, W / 1230));
      for (let j = 0; j < tail; j += 0.85) {
        const f = 1 - j / tail;
        ctx.globalAlpha = power * f * f * 0.65;
        dot(ctx, x + j, y - j * m.slope, thickness * (0.29 + 0.52 * f), "#ffffff");
      }
      ctx.globalAlpha = power * 0.4;
      halo(ctx, x, y, thickness * 6, "#ffffff");
      ctx.globalAlpha = power;
      dot(ctx, x, y, thickness * 1.36, "#ffffff");
    }
    ctx.globalAlpha = 1;
  }

  let inView = true;
  function request() {
    if (inView && W && H && !raf) raf = requestAnimationFrame(draw);
  }
  let visibility: IntersectionObserver | undefined;
  if ("IntersectionObserver" in window) {
    visibility = new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) {
        last = 0;
        request();
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
        active = false;
        trail = [];
      }
    });
    visibility.observe(main);
  }

  function draw(now: number) {
    raf = 0;
    const still = reduce.matches;
    if (!still && last && now - last < 15) {
      request();
      return;
    }
    const dt = last ? min(75, now - last) : 16;
    last = now;
    if (!still) time += dt * 0.001;
    cursorTime += dt;
    const duration = still ? 140 : 790;
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i];
      p.heat = 1 - (cursorTime - p.age) / duration;
      if (p.heat <= 0) trail.splice(i, 1);
    }
    if (active) {
      const x = (mx * rw) / W,
        y = (my * rw) / W,
        h = trail[trail.length - 1];
      if (h && hypot(h.x - x, h.y - y) < (brush * 0.16 * rw) / W) {
        h.age = cursorTime;
        h.heat = 1;
      } else {
        if (h) {
          const samples = min(10, Math.ceil(hypot(h.x - x, h.y - y) / ((brush * 0.34 * rw) / W)));
          for (let i = 1; i < samples; i++)
            trail.push({
              x: h.x + ((x - h.x) * i) / samples,
              y: h.y + ((y - h.y) * i) / samples,
              age: cursorTime,
              heat: 1,
            });
        }
        trail.push({ x, y, age: cursorTime, heat: 1 });
      }
      if (trail.length > 38) trail.splice(0, trail.length - 38);
    }
    paintRings();
    ctx.clearRect(0, 0, W, H);
    if (!still) starfield();
    if (active)
      for (const p of stars) {
        const f = 1 - hypot(mx - p.x, my - p.y) / brush;
        if (f > 0) {
          ctx.globalAlpha = f;
          dot(ctx, p.x, p.y, p.r * 1.9, p.color);
        }
      }
    const rScale = clamp(span / 1400) * 0.68 + 0.46;
    for (let i = 0; i < colors.length; i += 5) {
      ctx.globalAlpha = colors[i + 3];
      dot(
        ctx,
        ((colors[i] * W) / rw) * 1.007 - W * 0.003871,
        -1 + ((colors[i + 1] * 1.007 - rh * 0.00063) * W) / rw,
        colors[i + 4] * rScale,
        palette[colors[i + 2]],
      );
    }
    ctx.globalAlpha = 1;
    if (!still || (trail.length && (!active || now < stamp))) request();
  }

  // Observe input without covering links or other elements in the parent.
  function move(e: PointerEvent) {
    const rect = main.getBoundingClientRect();
    if (
      !rect.width ||
      !rect.height ||
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    ) {
      if (active) leave();
      return;
    }
    mx = ((e.clientX - rect.left) * W) / rect.width;
    my = ((e.clientY - rect.top) * H) / rect.height;
    active = true;
    stamp = performance.now() + 220;
    request();
  }
  function leave() {
    active = false;
    request();
  }
  function up(e: PointerEvent) {
    if (e.pointerType !== "mouse") leave();
  }
  function change() {
    showers = [];
    nextShot = time + 1.15;
    last = 0;
    request();
  }
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", move, options);
  window.addEventListener("pointerup", up, options);
  window.addEventListener("pointercancel", leave, options);
  document.documentElement.addEventListener("pointerleave", leave, options);
  window.addEventListener("blur", leave, options);
  window.addEventListener("scroll", leave, options);
  reduce.addEventListener("change", change, options);
  let timer = 0;
  const size = new ResizeObserver(() => {
    if (main.clientWidth !== W || main.clientHeight !== H) {
      window.clearTimeout(timer);
      timer = window.setTimeout(build, 70);
    }
  });
  size.observe(main);
  build();
  return () => {
    inView = false;
    events.abort();
    visibility?.disconnect();
    size.disconnect();
    window.clearTimeout(timer);
    cancelAnimationFrame(raf);
    scene.remove();
  };
}
