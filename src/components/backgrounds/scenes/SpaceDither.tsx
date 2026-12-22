'use client';
import { useEffect, useRef, type CSSProperties } from 'react';

// Example usage: <SpaceDither scene="meadow" />
// Supply a width via the parent. The canvas keeps a 16:9 aspect ratio.
export default function SpaceDither({
  scene = 'tidal',
  interactive = true,
  paused = false,
  maxWidth = 1440,
  style,
  className,
}: PlayerOptions & { scene?: SpaceScene; className?: string; style?: CSSProperties } = {}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) return mountSpace(ref.current, scene, { interactive, paused, maxWidth });
  }, [scene, interactive, paused, maxWidth]);
  return (
    <canvas
      ref={ref}
      width={1600}
      height={900}
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        width: '100%',
        height: 'auto',
        aspectRatio: '16/9',
        pointerEvents: 'none',
        background: 'black',
        ...style,
      }}
    />
  );
}
// Procedural pointillist landscapes. All coordinates use a 1600 by 900 artboard.
export type SpaceScene = 'tidal' | 'meadow' | 'spiral' | 'lightfall';
type RGB = [number, number, number];
type Beam = {
  path: Float32Array;
  color: RGB;
  spacing: number;
  offset: number;
  speed: number;
  level: number;
};
type Star = { x: number; y: number; size: number; phase: number; freq: number; hue: RGB };
type Grass = { x: number; y: number; dx: number; h: number; v: number; phase: number; flower: number };
const { abs, sin, cos, sqrt, exp, pow, floor, min, max, PI } = Math;
const tau = PI * 2;
const clip = (a: number) => max(0, min(1, a));
const mix = (a: number, b: number, c: number) => a + (b - a) * c;
const bell = (x: number) => exp(-x * x);
const ease = (x: number) => {
  x = clip(x);
  return x * x * (3 - 2 * x);
};
const white: RGB = [1, 1, 1],
  ice: RGB = [0.72, 0.84, 1],
  silver: RGB = [0.85, 0.9, 1],
  sun: RGB = [1, 0.69, 0.43],
  rose: RGB = [1, 0.34, 0.29],
  azure: RGB = [0.29, 0.59, 1];
const starsRGB: RGB[] = [white, ice, silver, sun, azure, rose, white, silver, ice];
const figures = {
  tidal: [869, 646, 30],
  meadow: [955, 630, 40],
  spiral: [1000, 616, 32],
  lightfall: [941, 616, 35],
};

function createSpace(scene: SpaceScene, W: number, H: number) {
  const d = W / 1600,
    size = W * H,
    base = new Float32Array(3 * size),
    frame = new Float32Array(3 * size);
  const threshold = new Float32Array(size),
    lut = new Float32Array(8192);
  let seed = 751;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const gaussian = () => rand() + rand() + rand() + rand() - 2;
  const oneOf = (options: RGB[]) => options[floor(rand() * options.length)];
  const noiseTable = Float32Array.from({ length: 65536 }, rand);
  function noise(x: number, y: number) {
    const i = floor(x),
      j = floor(y),
      k = (i + 257 * j) & 65535,
      a = ease(x - i),
      b = ease(y - j);
    return mix(
      mix(noiseTable[k], noiseTable[(k + 1) & 65535], a),
      mix(noiseTable[(k + 257) & 65535], noiseTable[(k + 258) & 65535], a),
      b,
    );
  }
  function fbm(x: number, y: number, count = 5) {
    let val = 0,
      amp = 0.53;
    for (let k = 0; k < count; k++) {
      val += noise(x, y) * amp;
      const tx = x * 1.62 - y * 1.31 + 19;
      y = x * 1.31 + y * 1.62 + 37;
      x = tx;
      amp *= 0.5;
    }
    return val;
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = 0;
      for (let j = 0; j < 3; j++) v = v * 4 + ((((x ^ y) >> j) & 1) * 2 + ((y >> j) & 1));
      threshold[y * W + x] = ((v + 0.5) / 64 - 0.5) * 0.84 + (rand() - 0.5) * 0.38;
    }
  for (let i = 0; i < lut.length; i++) lut[i] = 255 * (1 - exp(-i / 1010));
  let buf = base;
  function add(p: number, c: RGB, v: number) {
    buf[p] += v * c[0];
    buf[p + 1] += v * c[1];
    buf[p + 2] += v * c[2];
  }
  function dust(x: number, y: number, c: RGB, v: number) {
    x *= d;
    y *= d;
    if (x < 0 || y < 0 || x >= W - 1 || y >= H - 1) return;
    const ix = x | 0,
      iy = y | 0,
      k = (iy * W + ix) * 3;
    x -= ix;
    y -= iy;
    add(k, c, v * (1 - x) * (1 - y));
    add(k + 3, c, v * x * (1 - y));
    add(k + W * 3, c, v * (1 - x) * y);
    add(k + W * 3 + 3, c, v * x * y);
  }
  function glow(x: number, y: number, r: number, c: RGB, v: number) {
    x *= d;
    y *= d;
    r *= d;
    const xx = max(0, floor(x - r)),
      yy = max(0, floor(y - r)),
      inv = 1 / (r * r);
    for (let j = yy; j <= min(H - 1, y + r); j++)
      for (let i = xx; i <= min(W - 1, x + r); i++) {
        const n = 1 - ((j - y) ** 2 + (i - x) ** 2) * inv;
        if (n > 0) add((j * W + i) * 3, c, v * n * n * n);
      }
  }
  function flare(x: number, y: number, c: RGB, v: number) {
    dust(x, y, c, v * 2.1);
    if (v > 0.35) glow(x, y, 1.8 + v * 0.36, c, v * 0.53);
    if (v > 0.82) glow(x, y, 3 + v * 2.8, c, v * 0.11);
    if (v > 1.45) glow(x, y, 12 + v * 4, c, v * 0.026);
    if (v > 2.8)
      for (let j = 1; j < 8; j++) {
        const e = v * 0.14 * bell(j / 3.5);
        dust(x + j, y, c, e);
        dust(x - j, y, c, e);
        dust(x, y + j, c, e);
        dust(x, y - j, c, e);
      }
  }
  const beams: Beam[] = [],
    stars: Star[] = [],
    grass: Grass[] = [];
  const [personX, personY, personH] = figures[scene];
  const isField = scene === 'meadow',
    isSpiral = scene === 'spiral',
    isFall = scene === 'lightfall';
  function ridge(x: number) {
    const t = x - 1000;
    return 616 - 0.245 * t - 0.00021 * t * t + 6 * sin(t * 0.012) + 1.6 * sin(t * 0.049);
  }
  function ground(x: number) {
    return 596 + 4 * sin(x * 0.009) + 2 * sin(x * 0.018) + 6 * sin(x * 0.0031);
  }
  function skyStars() {
    for (let i = 0; i < (isField ? 6400 : 14100); i++) {
      const x = rand() * 1600,
        y = rand() * 900;
      if (isField && (x > earthLimb(y) - 6 || y > ground(x) - 5)) continue;
      if (isSpiral && y > ridge(x)) continue;
      const c = oneOf(starsRGB);
      const a = (0.028 + pow(rand(), 6) * 0.44) * (isField ? 2.19 : 0.55);
      if (rand() < 0.067) {
        stars.push({
          x,
          y,
          hue: c,
          phase: rand() * tau,
          freq: 2 + floor(rand() * 6),
          size: a * (isField ? 5 : 4),
        });
      } else dust(x, y, c, a);
    }
  }
  function track(path: Float32Array, index: number, x: number, y: number, v: number) {
    path[index * 3] = x;
    path[index * 3 + 1] = y;
    path[index * 3 + 2] = v;
  }
  const segments = 192;
  function point(path: Float32Array, t: number, c: RGB, v: number, jitter: number = 0, shine = false) {
    const n = t * segments,
      i = floor(n) * 3,
      f = n - floor(n);
    const x = mix(path[i], path[i + 3], f),
      y = mix(path[i + 1], path[i + 4], f) + jitter;
    const power = mix(path[i + 2], path[i + 5], f) * v;
    if (power < 0.004 || (isSpiral && y > ridge(x) - 1)) return;
    if (shine && power > (isFall ? 0.84 : 0.37)) flare(x, y, c, min(2.6, power));
    else dust(x, y, c, power);
  }
  function streams() {
    const total = isFall ? 1490 : isSpiral ? 1650 : 2050;
    for (let l = 0; l < total; l++) {
      const path = new Float32Array((segments + 1) * 3);
      const h = rand(),
        p = rand() * tau,
        off = rand(),
        tint = rand();
      let col: RGB = silver,
        gain = 1;
      if (scene === 'tidal') {
        // An asymmetric hairpin with a compressed inner lip and branching outer streams.
        const lane = pow(h, 1.93),
          r = lane * 750;
        col = tint < 0.08 ? sun : tint < 0.115 ? rose : tint < 0.35 ? ice : silver;
        const wisps = pow(0.33 + 0.67 * noise(lane * 43, 19), 2) * (0.64 + noise(lane * 241, 4));
        gain = (0.07 + 0.53 * rand() ** 3) * (0.28 + wisps * 1.5);
        for (let i = 0; i <= segments; i++) {
          const t = (i / segments) * 2.25 - 1.13;
          const a = t * t,
            reach = 1004 + r - 1030 * a - 160 * a * a;
          const shift = lane ** 0.67;
          const x =
            reach +
            shift * (62 * sin(t * 5.4 + lane * 4) + 27 * sin(t * 12 + lane * 17) + 8 * sin(34 * t + p));
          const y =
            560 +
            250 * t -
            38 * a +
            13 * t * a -
            58 * a * a +
            (0.83 * t - 0.065) * r +
            shift * (60 * sin(5.8 * t + lane * 8) + 18 * sin(t * 16 + lane * 9) + 5 * sin(t * 75 + p)) +
            gaussian() * (0.38 + 3 * lane);
          const val =
            (0.42 + 1.1 * bell((t - 0.07) / 0.49) + 0.27 * bell((t + 0.73) / 0.21)) *
            (0.55 + noise(lane * 29, t * 9) * 1.05) *
            (0.13 + 1.03 * exp(-lane * 3.4)) *
            ease((1.04 - abs(t)) / 0.14);
          track(path, i, x, y, val);
        }
      } else if (isSpiral) {
        // A tilted logarithmic spiral viewed from a low ridge.
        const branch = floor(rand() * 4),
          r0 = gaussian(),
          blur = pow(rand(), 2);
        const angle = branch * 0.43 - 1.21 + r0 * (0.24 + 0.61 * blur);
        col = tint < 0.15 ? sun : tint < 0.2 ? azure : tint < 0.55 ? [1, 0.915, 0.81] : silver;
        gain = 0.029 + 0.33 * pow(rand(), 3);
        for (let i = 0; i <= segments; i++) {
          const t = i / segments,
            r = 35 + 1420 * t;
          const a =
            angle + 2.67 * pow(t, 0.69) + 0.095 * sin(t * 6 + angle * 2) + 0.022 * sin(13 * t + p);
          const x = 1100 - r * 1.27 * cos(a) + blur * 9 * sin(t * 21 + p);
          const y =
            686 - r * 0.49 * sin(a) - r * 0.079 + blur * 30 * sin(t * 8 + p) + gaussian() * blur * 7;
          const cloud = 0.28 + 1.38 * noise(t * 13, angle * 3 + branch * 2 + 0.8 * sin(10 * t));
          const val =
            (1.2 + 1.8 * exp(-t * 5)) *
            cloud *
            ease(t * 10) *
            ease((1 - t) * 2.4) *
            (0.42 + 0.58 * ease((y - 20) / 420));
          track(path, i, x, y, val);
        }
      } else {
        const r = pow(h, 1.68);
        const arc = off * 0.39 + 1.14;
        gain = (0.092 + 0.67 * pow(rand(), 3)) * (0.19 + 2.5 * noise(r * 41, 5) ** 3);
        col = tint < 0.04 ? rose : tint < 0.2 ? ice : tint < 0.55 ? azure : [0.24, 0.41, 0.94];
        for (let i = 0; i <= segments; i++) {
          const t = i / segments;
          const x =
            20 +
            1740 * r +
            1000 * pow(t, 2.9) +
            156 * cos(3.7 * t + arc) +
            20 * sin(r * 7) +
            17 * sin(t * 4 + r * 27) +
            8 * sin(7 * t + p);
          const y = -100 + 731 * (1 - pow(1 - t, 1.48)) + 42 * (r - 0.4) * t + gaussian() * 0.45;
          const v = (0.84 + 1.3 * t ** 3) * (0.16 + 1.1 * (1 - r) ** 2) * (0.37 + noise(r * 24, t * 6));
          track(path, i, x, y, v);
        }
      }
      const line = rand() < 0.25;
      const N = line ? 1530 : 490;
      const spread = rand() ** 3 * (isFall ? 1.4 : 28) + 0.48;
      const strength = gain * (line ? 0.24 : 1) * d * d;
      for (let j = 0; j < N; j++) {
        const t = line ? (j + rand()) / N : rand();
        point(path, t, col, strength * (0.22 + rand() ** 5 * 3.9), gaussian() * spread);
      }
      if (!isFall && rand() < 0.37) {
        const mid = 0.09 + 0.82 * rand(),
          c = rand() < 0.48 ? sun : rand() < 0.5 ? ice : rose;
        for (let j = 0; j < 42; j++) {
          const u = mid + gaussian() * 0.037;
          point(path, u, c, pow(rand(), 6) * (j === 0 ? 3 : 0.67), gaussian() * 13, true);
        }
      }
      if (l % (isFall ? 2 : 3) === 0) {
        const spacing = 1 / (18 + floor(rand() * 61));
        const speed = (isFall ? 1 : rand() < 0.15 ? 1 : 2) * (3 + floor(rand() * 6)) * spacing;
        beams.push({
          path,
          color: col,
          spacing,
          offset: rand(),
          speed,
          level: (0.21 + rand() ** 4 * 1.73) * (isFall ? 1.6 : 1),
        });
      }
    }
  }
  function flow(t: number) {
    for (const beam of beams) {
      const { path, color, spacing, offset, speed, level } = beam;
      const start = (offset + t * (speed === 0 ? 15 : speed / spacing)) % 1;
      for (let j = 0; j < 1 / spacing; j++) {
        const u = (start + j) * spacing;
        if (u >= 1) break;
        const fl = 0.62 + 0.38 * sin(u * (47 + offset * 108) + offset * 317 + t * tau * 3);
        const surge =
          0.98 + 0.94 * pow(0.5 + 0.5 * cos(u * (10 + offset * 8) - t * tau * 2 + offset * 5), 7);
        point(
          path,
          u,
          color,
          level *
            fl *
            surge *
            (isFall ? 0.76 : (isSpiral ? 0.79 : 1) * ease(u * 12) * ease((1 - u) * 12)),
          0,
          true,
        );
      }
    }
  }
  // Soft light is derived from the dust density at two spatial scales.
  function bloom(radius: number, gain: number) {
    const w = W >> 2,
      h = H >> 2;
    const a = new Float32Array(w * h * 3),
      b = new Float32Array(a.length);
    for (let y = 0; y < h * 4; y++)
      for (let x = 0; x < w * 4; x++) {
        const offset = (y * W + x) * 3,
          k = ((y >> 2) * w + (x >> 2)) * 3;
        for (let c = 0; c < 3; c++) a[k + c] += min(3, base[offset + c]) / 16;
      }
    const r = max(1, Math.round((radius * d) / 4)),
      norm = 1 / (r * 2 + 1);
    for (let step = 0; step < 3; step++) {
      for (let y = 0; y < h; y++)
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          const start = y * w * 3 + c;
          for (let x = -r; x < w; x++) {
            sum += a[start + min(w - 1, x + r) * 3];
            if (x > r) sum -= a[start + (x - r - 1) * 3];
            if (x >= 0) b[start + x * 3] = sum * norm;
          }
        }
      for (let x = 0; x < w * 3; x++) {
        let sum = 0;
        for (let y = -r; y < h; y++) {
          sum += b[x + min(h - 1, y + r) * w * 3];
          if (y > r) sum -= b[x + (y - r - 1) * w * 3];
          if (y >= 0) a[x + y * w * 3] = sum * norm;
        }
      }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const k = (min(h - 2, y >> 2) * w + min(w - 2, x >> 2)) * 3,
          p = (y * W + x) * 3;
        const fx = (x & 3) * 0.25,
          fy = (y & 3) * 0.25;
        for (let c = 0; c < 3; c++) {
          const i = k + c,
            j = i + w * 3;
          base[p + c] += gain * mix(mix(a[i], a[i + 3], fx), mix(a[j], a[j + 3], fx), fy);
        }
      }
  }
  function terrain() {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = i / d,
          y = j / d,
          k = (j * W + i) * 3;
        if (isSpiral) {
          const z = y - ridge(x),
            dx = x - 1105;
          const center = bell(dx / 420) * bell((y - 630) / 230);
          if (z < 0) {
            add(k, [1, 0.93, 0.85], center * 1.13 * (0.71 + 0.6 * fbm(x * 0.013, y * 0.009, 4)));
            continue;
          }
          const u = fbm(x * 0.003 + y * 0.009, z * 0.065 + 0.6 * sin(x * 0.013), 4);
          const q =
            (0.14 + 1.83 * center) * (0.018 + u ** 4) * (rand() ** 8 * 8 + 0.14) * exp(-z * 0.011);
          const top = exp(-z * 0.13) * 0.21 * center;
          base[k] = q * 0.82 + top;
          base[k + 1] = q * 0.84 + top;
          base[k + 2] = q + top;
        } else if (isFall) {
          const z = y - 616 - 0.027 * (x - 941) + 0.000014 * (x - 941) ** 2;
          const bg = bell((x - 340) / 1100);
          if (z < 0) {
            const v =
              exp(z / (58 + 86 * bg)) * (0.6 + noise(x * 0.001, y * 0.006)) * (0.035 + 0.53 * bg);
            add(k, [0.24, 0.53, 1], v);
            add(k, [0.76, 0.92, 1], (1.7 * bg + 0.31) * exp(z / 33));
            if (z > -10) add(k, white, (10 + z) * 0.21);
          } else {
            const grain = noise(x * 0.003, z * 0.74);
            const band = bell((z - 113) / 36) + 0.2 * bell((z - 164) / 27);
            const stripe = bell((z - 119) / 7) + 0.9 * bell((z - 87) / 4.5);
            const haze = bell((z - 55) / 39);
            const s = (0.07 + noise(0.006 * x, z * 0.18) ** 2) * (0.47 + grain) * (0.8 + rand() * 0.36);
            const beam = (z < 34 ? 3.5 : 1.2 * exp((34 - z) * 0.097)) * (1.5 + grain * 0.65);
            base[k] = beam + (1.38 * band + stripe * 1.8 + 0.32 * haze) * s;
            base[k + 1] = beam + (0.32 * band + stripe * 1.12 + 0.39 * haze) * s;
            base[k + 2] = beam + (0.11 * band + stripe * 0.81 + 1.36 * haze) * s;
          }
        }
      }
    if (isFall)
      for (let i = 0; i < 35000; i++) {
        const x = rand() * 1600,
          z = pow(rand(), 2) * 239 + 33,
          y = 616 + 0.027 * (x - 941) - 0.000014 * (x - 941) ** 2 + z;
        const a = (0.04 + rand() ** 4 * 1.3) * (0.85 - (0.56 * z) / 265);
        const color = oneOf([azure, ice, rose, sun, azure, azure]);
        dust(x, y, color, a);
        if (i % 12 === 0) glow(x, y, 2.3, color, a * 0.82);
      }
  }
  const cloudIndex: number[] = [],
    cloudMask: number[] = [],
    cloudTex: number[] = [];
  function earthLimb(y: number) {
    return 2860 - sqrt(2170 ** 2 - (y - 1425) ** 2);
  }
  function field() {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = i / d,
          y = j / d,
          z = y - ground(x),
          k = (j * W + i) * 3;
        if (z < 0) {
          const x0 = x - 2860,
            y0 = y - 1425;
          const rad = sqrt(x0 * x0 + y0 * y0);
          const dist = 2170 - rad;
          const lat = 1.1 - (0.65 * y) / 640;
          if (dist < 0) {
            add(
              k,
              [0.09, 0.44, 1],
              lat * (0.79 * exp(dist / 32) + 1.8 * exp(dist / 5.1) + 0.125 * exp(dist / 67)),
            );
          } else {
            const h = sqrt(dist * 4340 - dist * dist),
              a = Math.atan2(y0, -x0);
            const u = a * 14,
              v = h * 0.0058;
            const n = fbm(u * 2, v * 2, 5),
              mask = fbm(u + 0.42 * n, v + 0.28 * n, 6);
            const ocean = 0.38 + 0.38 * n + 0.22 * mask;
            const coast = ease((mask - 0.55) * 9) * ease((n - 0.23) * 4);
            const m = exp(-dist / 113);
            const light = (0.71 + 0.48 * lat) * (1 - 0.45 * clip(dist / 733));
            add(k, [0.11, 0.5, 1], ocean * light);
            add(k, [0.16, 0.18, 0.12], coast * light);
            add(k, [0.17, 0.65, 1], light * (m * 0.83 + 1.98 * exp(-dist / 17)));
            add(k, white, exp(-dist / 9) * 2.65);
            const warp = fbm(u * 1.32, v * 1.42, 4);
            const clouds = fbm(u * 5.93 + 3.36 * warp, v * 5.3 + 2.55 * mask, 7);
            const high = ease((clouds - 0.48) * 5.1),
              low = ease((clouds - 0.28) * 3.93);
            const density = (0.25 * low + high * (0.18 + 1.82 * high)) * (1.12 - (0.4 * dist) / 790);
            cloudTex.push(density);
            cloudMask.push(light * (0.75 + 0.65 * m));
            cloudIndex.push(k);
          }
        } else {
          const north = exp(-z / 111),
            fx = x - 960;
          const hot = bell(fx / 367) * bell((z - 22) / 54);
          const streak =
            noise(x * 0.005, z * 0.091 + sin(0.009 * x)) * 0.74 + 0.26 * noise(x * 0.033, z * 0.2);
          const fill = (0.44 + streak * 1.16) * (0.32 + 0.55 * rand());
          const g = (0.34 * north + 1.3 * hot) * fill;
          base[k] = g * (0.34 + 0.5 * hot);
          base[k + 1] = g;
          base[k + 2] = g * 0.104 + 0.015 * north;
        }
      }
    for (let j = 0; j < 56000; j++) {
      const x = 1600 * rand(),
        z = rand() ** 1.35 * 434,
        y = ground(x) + z;
      const n = noise(x * 0.017, y * 0.041),
        f = z / 323,
        hot = bell((x - 951) / 319) * bell((z - 37) / 58);
      const h = (2.6 + f * f * 99) * (0.4 + rand() * 0.9) * (0.5 + n);
      const v =
        (0.1 + 0.53 * rand() ** 2) * (0.39 + 1.1 * n) * exp(-z / 136) + hot * (0.63 + 1.26 * rand());
      const blade = {
        x,
        y,
        dx: h * (gaussian() * 0.37 - 0.14),
        h,
        v,
        phase: x * 0.027 + z * 0.07 + rand(),
        flower: rand() > 0.986 ? rand() : 0,
      };
      if (rand() < 0.21) grass.push(blade);
      else drawBlade(blade, 0);
    }
    grass.sort((a, b) => a.y - b.y);
  }
  function drawBlade(b: Grass, t: number) {
    const { x, y, dx, h, v, phase, flower } = b;
    const wind = t === 0 ? 0 : sin(phase + t) * 0.11 + sin(phase * 0.44 + t * 2) * 0.09 + 0.05;
    const shine = v * (1 + wind * 1.8),
      len = h * d;
    for (let i = 0; i < len; i++) {
      const s = i / len,
        px = ((x + s * dx + h * s * s * wind) * d) | 0,
        py = (y * d - i) | 0;
      if (px < 0 || px >= W || py < 0 || py >= H) continue;
      const k = (py * W + px) * 3,
        q = shine * (0.28 + 0.92 * s);
      buf[k] = buf[k] * 0.32 + q * (0.22 + 0.34 * s);
      buf[k + 1] = buf[k + 1] * 0.32 + q;
      buf[k + 2] = buf[k + 2] * 0.32 + q * 0.106;
    }
    if (flower > 0) {
      const u = x + dx + h * wind;
      glow(u, y - h, 1.2 + flower * 2.7, flower < 0.5 ? ice : sun, v * 1.1 + 0.08);
      dust(u, y - h, white, 0.28 + 0.66 * flower);
    }
  }
  function wind(t: number) {
    // Advect the cloud field along the limb. The texture wraps over the loop.
    const a = sin(t * tau),
      b = cos(t * tau);
    for (let i = 0; i < cloudIndex.length; i++) {
      const k = cloudIndex[i],
        row = floor(k / (W * 3));
      const shift = (a * 12 + (1 - b) * 4 * sin(row * 0.021)) * d,
        cell = i + floor(shift),
        f = shift - floor(shift);
      const value =
        (abs((cloudIndex[cell] || -500) - k) > abs(shift * 3) + 6 ||
        abs((cloudIndex[cell + 1] || -500) - k) > abs(shift * 3) + 6
          ? cloudTex[i]
          : mix(cloudTex[cell], cloudTex[cell + 1], f)) * cloudMask[i];
      frame[k] += value * 0.83;
      frame[k + 1] += value;
      frame[k + 2] += value * 1.08;
    }
    for (const blade of grass) drawBlade(blade, t * tau * 2 + 0.38);
  }
  function walker(t: number) {
    const x = personX,
      y = personY,
      sz = personH / 36;
    const len = isField ? 131 : isSpiral ? 155 : isFall ? 84 : 35;
    const dy = isField ? 0.19 : isSpiral ? 0.39 : isFall ? 0.17 : 0.62;
    for (let j = 0; j < len * d; j++) {
      const f = j / (len * d),
        xx = floor(x * d - j),
        yy = floor(y * d + j * dy);
      const width = d * (1.1 + 2.6 * sin(f * PI) + 2 * f);
      for (let l = floor(-width); l < width; l++) {
        const k = ((yy + l) * W + xx) * 3,
          v = 0.16 + f * 0.73;
        frame[k] *= v;
        frame[k + 1] *= v;
        frame[k + 2] *= v;
      }
    }
    function stroke(
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      r: number,
      end = r,
      color: RGB = [0.007, 0.008, 0.012],
    ) {
      const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * sz * d * 1.7);
      for (let i = 0; i <= n; i++) {
        const f = i / max(1, n),
          u = (x + sz * mix(x1, x2, f)) * d,
          v = (y + sz * mix(y1, y2, f)) * d,
          w = mix(r, end, f) * sz * d;
        for (let j = floor(v - w); j <= v + w; j++)
          for (let a = floor(u - w); a <= u + w; a++) {
            if ((j - v) ** 2 + (a - u) ** 2 > w * w) continue;
            const k = (j * W + a) * 3;
            frame[k] = color[0];
            frame[k + 1] = color[1];
            frame[k + 2] = color[2];
          }
      }
    }
    stroke(-1.9, -14, -2.4, -7, 1.85, 1.23);
    stroke(-2.4, -7, -3, -1, 1.28, 1);
    stroke(-3, -1, -4, -0.45, 1);
    stroke(1.5, -14, 2.3, -8, 1.76, 1.36);
    stroke(2.3, -8, 3, -1, 1.28, 1);
    stroke(3, -1, 5, -0.6, 1);
    stroke(-0.33, -24, 0.25, -15, 4.75, 3.83);
    stroke(0, -26, 0, -29, 3.08, 1.8);
    stroke(0, -32, 0.3, -30, 2.7, 2.58);
    stroke(-3.85, -24, -5.44, -18, 1.45, 1.1);
    stroke(-5.44, -18, -5.1, -14, 1.1, 0.86);
    stroke(-4.65, -23, -5.33, -18, 2.1, 1.65, [0.017, 0.02, 0.03]);
    if (isFall) {
      stroke(3.7, -24, 6.3, -18, 1.49, 1.05);
      stroke(6.3, -18, 10, -22, 1.16, 0.9);
      stroke(10.4, -35, 10.1, 0, 0.74);
    } else {
      stroke(3.67, -24, 5.4, -18, 1.37, 1.22);
      stroke(5.4, -18, 5.7, -13, 1.1, 0.86);
    }
    if (isField || isSpiral) {
      for (let i = 0; i < 19; i++) {
        const tip = (n: number) => -26 - n * 0.14 + n * 0.105 * sin(n * 0.48 - t * tau * 3);
        stroke(
          -2 - i,
          tip(i),
          -3 - i,
          tip(i + 1),
          1.33 - i * 0.046,
          1.33 - i * 0.046,
          isField ? [0.32, 0.05, 0.018] : [0.04, 0.034, 0.055],
        );
      }
    }
  }
  function meteor(t: number) {
    const u = (t * 3) % 1;
    if (u > 0.197) return;
    const n = floor(t * 3),
      p = u / 0.197;
    const x = 630 + 184 * n - p * 450,
      y = 72 + 33 * n + p * 166;
    for (let j = 0; j < 146; j++) dust(x + j, y - j * 0.369, ice, 1.2 * sin(PI * p) * bell(j / 48));
    glow(x, y, 6, white, sin(PI * p) * 0.53);
  }
  skyStars();
  if (isFall) {
    for (let n = 0; n < 84; n++) {
      const path = new Float32Array((segments + 1) * 3),
        p = rand(),
        depth = 37 + rand() ** 2 * 225;
      for (let j = 0; j <= segments; j++) {
        const x = (j / segments) * 1660 - 30;
        track(
          path,
          j,
          x,
          616 + 0.027 * (x - 941) - 0.000014 * (x - 941) ** 2 + depth + 1.4 * sin(x * 0.004 + p * 6),
          1,
        );
      }
      beams.push({
        path,
        color: oneOf(starsRGB),
        spacing: 1 / (48 + floor(rand() * 49)),
        offset: p,
        speed: 0,
        level: 1.6 * rand(),
      });
    }
  }
  if (isField) field();
  else {
    streams();
    bloom(6, 0.74);
    bloom(33, 0.31);
    if (isFall || isSpiral) terrain();
  }
  buf = frame;
  function render(
    out: Uint8ClampedArray,
    t: number,
    mouse?: { x: number; y: number; strength: number },
  ) {
    t = t - floor(t);
    frame.set(base);
    if (isField) wind(t);
    else flow(t);
    for (const s of stars) {
      const phase = s.phase + t * tau * s.freq,
        p = 0.5 + 0.5 * cos(phase);
      flare(s.x, s.y, s.hue, s.size * (0.14 + p * p));
    }
    meteor(t);
    if (mouse && mouse.strength > 0.01) {
      const cx = mouse.x * W,
        cy = mouse.y * H;
      for (let i = 0; i < 340; i++) {
        const r = (i / 340) ** 0.65 * 103 * d,
          a = i * 2.4 + t * tau * (1 + (i % 2));
        const x = floor(cx + cos(a) * r),
          y = floor(cy + sin(a) * r);
        if (x < 0 || x >= W || y < 0 || y >= H) continue;
        const k = (y * W + x) * 3;
        const e = (1 - i / 340) * mouse.strength;
        add(k, starsRGB[i % 9], e * (0.19 + frame[k] * 1.8) * (0.5 + 0.5 * sin(a * 3)));
      }
    }
    walker(t);
    for (let i = 0; i < size; i++) {
      const from = i * 3,
        to = i * 4,
        th = threshold[i];
      for (let c = 0; c < 3; c++) {
        const v = lut[min(8191, (frame[from + c] * 1024) | 0)];
        const q = ((v / 43 + 0.5 + th) | 0) * 43;
        out[to + c] = 0.24 * v + 0.76 * q;
      }
      out[to + 3] = 255;
    }
  }
  return render;
}

type PlayerOptions = { interactive?: boolean; paused?: boolean; maxWidth?: number };
function mountSpace(canvas: HTMLCanvasElement, scene: SpaceScene, options: PlayerOptions = {}) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return () => {};
  const ctx = context;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const opt = { passive: true, signal: controller.signal };
  let w = 0,
    h = 0,
    frame: ImageData,
    draw: ReturnType<typeof createSpace> | undefined;
  let raf = 0,
    visible = true,
    previous = 0,
    elapsed = 0,
    resizeTimer = 0;
  const mouse = { x: 0.5, y: 0.5, strength: 0 };
  let goal = 0;
  function animate(time: number) {
    raf = 0;
    if (!visible || document.hidden || !draw) return;
    const delta = previous ? time - previous : 0;
    if (previous && delta < 30) {
      raf = requestAnimationFrame(animate);
      return;
    }
    previous = time;
    const still = motion.matches || options.paused;
    if (!still) elapsed = (elapsed + Math.min(delta, 125)) % 12000;
    mouse.strength += (goal - mouse.strength) * 0.26;
    draw(frame.data, elapsed / 12000, mouse);
    ctx.putImageData(frame, 0, 0);
    if (!still || Math.abs(goal - mouse.strength) > 0.01) raf = requestAnimationFrame(animate);
  }
  function start() {
    if (visible && !raf && !document.hidden && draw) raf = requestAnimationFrame(animate);
  }
  function resize() {
    if (!visible || !canvas.clientWidth) return;
    const cap = Math.min(1920, Math.max(480, options.maxWidth || 1440));
    const width =
      16 *
      Math.floor(
        Math.min(cap, Math.max(480, canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.8))) / 16,
      );
    if (width === w) return;
    w = width;
    h = (w * 9) / 16;
    draw = createSpace(scene, w, h);
    canvas.width = w;
    canvas.height = h;
    frame = ctx.createImageData(w, h);
    previous = 0;
    start();
  }
  function pointer(e: PointerEvent) {
    if (!visible || motion.matches || options.paused) return;
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) / rect.width;
    mouse.y = (e.clientY - rect.top) / rect.height;
    goal = mouse.x >= 0 && mouse.x < 1 && mouse.y >= 0 && mouse.y < 1 ? 1 : 0;
    start();
  }
  function reset() {
    goal = 0;
    start();
  }
  function refresh() {
    previous = 0;
    reset();
  }
  if (options.interactive !== false) {
    window.addEventListener('pointermove', pointer, opt);
    window.addEventListener('pointerdown', pointer, opt);
    window.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerType !== 'mouse') reset();
      },
      opt,
    );
    window.addEventListener('pointercancel', reset, opt);
    document.documentElement.addEventListener('pointerleave', reset, opt);
    window.addEventListener('blur', reset, opt);
    window.addEventListener('scroll', reset, opt);
  }
  motion.addEventListener('change', refresh, opt);
  document.addEventListener('visibilitychange', refresh, opt);
  const size = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  });
  size.observe(canvas);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      resize();
      refresh();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  });
  view.observe(canvas);
  resize();
  return () => {
    visible = false;
    window.clearTimeout(resizeTimer);
    controller.abort();
    cancelAnimationFrame(raf);
    size.disconnect();
    view.disconnect();
    draw = undefined;
  };
}
