/**
 * Flat-illustration landscape: sky, cumulus clouds, pointed trees, layered
 * meadow — plus <FlatGrass/>, flat pointy grass tufts with spring physics
 * that sway in the wind and part around the cursor.
 *
 * Her component, brought over as written.
 */

import { useEffect, useMemo, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

export const SCENE = {
  sky: '#8fbadb',
  cloud: '#fbf9f4',
  cloudShade: '#d5e3ea',
  haze: '#a9c8df',
  hillDark: '#5c6a48',
  hillOlive: '#6a7c3f',
  treeDark: '#5b6847',
  treeLight: '#9ba97b',
  meadowLight: '#d4e0b4',
  meadow: '#9eab79',
  speck: '#e4ecce',
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Circle = [number, number, number];

/** A cumulus: dome of overlapping circles + shaded lower puffs. */
function makeCloud(cx: number, base: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  const white: Circle[] = [];
  const shade: Circle[] = [];
  const inner: Circle[] = [];
  const n = Math.max(4, Math.round(w / 34));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = Math.PI * (1 - t);
    const x = cx + Math.cos(a) * w * 0.46 + (r() - 0.5) * 20;
    const dome = Math.pow(Math.sin(a), 0.8);
    const y = base - dome * h * (0.55 + r() * 0.25);
    const k = Math.min(1, w / 400);
    const rad = (34 + r() * 26) * k + dome * h * 0.2;
    white.push([x, y, rad]);
  }
  for (let i = 0; i < n; i++) {
    const x = cx + (r() - 0.5) * w * 0.75;
    const y = base - r() * h * 0.45;
    white.push([x, y, (50 + r() * 40) * Math.min(1, w / 400)]);
  }
  for (let i = 0; i < n + 2; i++) {
    const x = cx - w * 0.55 + (i / (n + 1)) * w * 1.1;
    shade.push([x, base + 8 - r() * 30 * Math.min(1, w / 400), (32 + r() * 30) * Math.min(1, w / 400)]);
  }
  for (let i = 0; i < Math.round(n * 0.45); i++) {
    const x = cx - w * 0.38 + r() * w * 0.45;
    const y = base - h * 0.08 - r() * h * 0.32;
    inner.push([x, y, (26 + r() * 26) * Math.min(1, w / 400)]);
  }
  return { white, shade, inner };
}

function Cloud({ id, cx, base, w, h, seed }: { id: string; cx: number; base: number; w: number; h: number; seed: number }) {
  const c = useMemo(() => makeCloud(cx, base, w, h, seed), [cx, base, w, h, seed]);
  return (
    <g>
      {c.shade.map(([x, y, r], i) => (
        <circle key={`s${i}`} cx={x} cy={y} r={r} fill={SCENE.cloudShade} />
      ))}
      <defs>
        <clipPath id={id}>
          {c.white.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} />
          ))}
        </clipPath>
      </defs>
      {c.white.map(([x, y, r], i) => (
        <circle
          key={`w${i}`}
          cx={x}
          cy={y}
          r={r}
          fill={SCENE.cloud}
          className="cloud-puff"
          style={{ animationDuration: `${7 + (i % 5) * 1.7}s`, animationDelay: `${-(i * 1.3) % 9}s` }}
        />
      ))}
      <g clipPath={`url(#${id})`}>
        {c.inner.map(([x, y, r], i) => (
          <circle key={`i${i}`} cx={x} cy={y + 10} r={r} fill={SCENE.cloudShade} />
        ))}
      </g>
    </g>
  );
}

function tree(x: number, b: number, w: number, h: number) {
  return `M${x - w / 2},${b} C${x - w / 2},${b - h * 0.45} ${x - w * 0.16},${b - h} ${x},${b - h} C${x + w * 0.16},${b - h} ${x + w / 2},${b - h * 0.45} ${x + w / 2},${b} Z`;
}

const TREES: { x: number; w: number; h: number; light?: boolean }[] = [
  { x: 70, w: 54, h: 70 },
  { x: 118, w: 40, h: 46, light: true },
  { x: 250, w: 46, h: 54, light: true },
  { x: 300, w: 40, h: 40 },
  { x: 338, w: 48, h: 82 },
  { x: 520, w: 30, h: 30 },
  { x: 930, w: 36, h: 36, light: true },
  { x: 1030, w: 50, h: 62 },
  { x: 1088, w: 60, h: 98, light: true },
  { x: 1180, w: 32, h: 30 },
  { x: 1238, w: 46, h: 64 },
  { x: 1300, w: 52, h: 120, light: true },
  { x: 1352, w: 38, h: 50, light: true },
  { x: 1402, w: 44, h: 62 },
];

const SPECKS: [number, number][] = [
  [60, 772], [210, 748], [400, 790], [560, 740], [760, 812], [880, 760],
  [1010, 748], [1170, 800], [1310, 760], [1390, 836], [140, 862], [640, 872], [1100, 880],
];

/** skyless: leave the sky transparent so a giant 404 can sit between sky and clouds. */
export function FlatLandscape({ skyless = false }: { skyless?: boolean }) {
  const reduced = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 40, damping: 18 });
  const sy = useSpring(py, { stiffness: 40, damping: 18 });
  const cloudX = useTransform(sx, (v) => v * -18);
  const cloudY = useTransform(sy, (v) => v * -6);
  const treeX = useTransform(sx, (v) => v * -7);
  const hazeX = useTransform(sx, (v) => v * -10);

  useEffect(() => {
    const on = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth) * 2 - 1);
      py.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [px, py]);

  return (
    <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice">
      <style>{`
        @keyframes drift-a { 0% { transform: translate(-70px, 0) } 50% { transform: translate(10px, -6px) } 100% { transform: translate(70px, 0) } }
        @keyframes drift-b { 0% { transform: translate(60px, 0) } 50% { transform: translate(-5px, 5px) } 100% { transform: translate(-60px, 0) } }
        @keyframes sail { from { transform: translateX(-420px) } to { transform: translateX(1860px) } }
        @keyframes billow { 0%,100% { transform: scale(1) } 50% { transform: scale(1.055) } }
        .cloud-puff { transform-box: fill-box; transform-origin: center; animation: billow 8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .cloud-puff, .sail { animation: none !important } }
      `}</style>
      {!skyless && <rect width="1440" height="900" fill={SCENE.sky} />}

      <motion.g style={{ x: cloudX, y: cloudY }}>
        <g className="sail" style={{ animation: 'sail 70s linear infinite', animationDelay: '-12s' }}>
          <Cloud id="cl-s1" cx={0} base={230} w={170} h={60} seed={3} />
        </g>
        <g className="sail" style={{ animation: 'sail 95s linear infinite', animationDelay: '-60s' }}>
          <Cloud id="cl-s2" cx={0} base={120} w={120} h={44} seed={11} />
        </g>
        <g className="sail" style={{ animation: 'sail 82s linear infinite', animationDelay: '-35s' }}>
          <Cloud id="cl-s3" cx={0} base={330} w={210} h={70} seed={17} />
        </g>
        <g style={{ animation: reduced ? undefined : 'drift-b 26s ease-in-out infinite alternate' }}>
          <Cloud id="cl-a" cx={250} base={640} w={470} h={230} seed={7} />
        </g>
        <g style={{ animation: reduced ? undefined : 'drift-a 32s ease-in-out infinite alternate' }}>
          <Cloud id="cl-b" cx={1090} base={655} w={600} h={400} seed={21} />
        </g>
      </motion.g>

      <motion.g style={{ x: hazeX }}>
        <path
          d="M-40 640 C120 600 260 612 380 628 C520 608 640 622 760 630 C900 612 1040 620 1180 632 C1300 615 1400 620 1480 628 L1480 700 L-40 700 Z"
          fill={SCENE.cloudShade}
        />
        <path d="M-40 650 C200 636 360 644 600 652 C860 640 1100 648 1480 650 L1480 700 L-40 700 Z" fill={SCENE.haze} opacity={0.65} />
      </motion.g>

      <motion.g style={{ x: treeX }}>
        {TREES.map((t, i) => (
          <path key={i} d={tree(t.x, 700, t.w, t.h)} fill={t.light ? SCENE.treeLight : SCENE.treeDark} />
        ))}
        <path
          d="M-40 690 C60 676 150 668 260 676 C360 664 460 672 560 684 C680 676 820 680 920 686 C1040 672 1180 668 1300 676 C1380 670 1440 672 1480 676 L1480 760 L-40 760 Z"
          fill={SCENE.hillDark}
        />
        <path d="M560 690 C640 680 760 680 860 690 C800 698 640 700 560 690 Z" fill={SCENE.hillOlive} />
      </motion.g>

      <path d="M-40 712 C200 704 420 714 700 712 C980 708 1200 716 1480 710 L1480 900 L-40 900 Z" fill={SCENE.meadowLight} />
      <path
        d="M-40 790 C180 772 360 768 560 776 C760 784 900 790 1100 780 C1260 772 1380 778 1480 784 L1480 900 L-40 900 Z"
        fill={SCENE.meadow}
      />
      {SPECKS.map(([x, y], i) => (
        <g key={i} fill={SCENE.speck}>
          <circle cx={x} cy={y} r={2.2} />
          <circle cx={x + 7} cy={y - 3} r={2.2} />
          <circle cx={x + 13} cy={y + 1} r={2.2} />
        </g>
      ))}
    </svg>
  );
}

type Blade = { off: number; len: number; w: number; col: string };
type Tuft = { x: number; y: number; h: number; a: number; v: number; k: number; ph: number; blades: Blade[] };

const BACK = ['#b4c28c', '#a5b47e', '#c2ce9c', '#94a46e'];
const FRONT = ['#7f8f5b', '#8e9d68', '#6e7e4c', '#99a873'];

/**
 * row="back": lighter tufts scattered through the middle of the meadow.
 * row="front": darker, taller tufts along the bottom edge.
 */
export function FlatGrass({ row = 'back', density = 1 }: { row?: 'back' | 'front'; density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let W = 0, H = 0, dpr = 1;
    let tufts: Tuft[] = [];

    const build = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const scale = Math.min(1.25, Math.max(0.7, W / 1300));
      const count = Math.round((W / (row === 'back' ? 22 : 18)) * density);
      const pal = row === 'back' ? BACK : FRONT;
      tufts = [];
      for (let i = 0; i < count; i++) {
        const y = row === 'back' ? H * (0.42 + Math.random() * 0.5) : H * (0.6 + Math.random() * 0.42);
        const depth = y / H;
        const h = (row === 'back' ? 16 + Math.random() * 26 : 14 + Math.random() * 16) * scale * (0.7 + depth * 0.4);
        const n = 3 + Math.floor(Math.random() * 4);
        const blades: Blade[] = [];
        for (let b = 0; b < n; b++) {
          blades.push({
            off: (b / (n - 1) - 0.5) * (0.7 + Math.random() * 0.5) + (Math.random() - 0.5) * 0.2,
            len: 0.55 + Math.random() * 0.45,
            w: (row === 'back' ? 3 : 4.5) * scale * (0.8 + Math.random() * 0.5),
            col: pal[(Math.random() * pal.length) | 0],
          });
        }
        blades.sort((a, b) => b.len - a.len);
        tufts.push({ x: Math.random() * W, y, h, a: 0, v: 0, k: 50 + Math.random() * 30, ph: Math.random() * Math.PI * 2, blades });
      }
      tufts.sort((a, b) => a.y - b.y);
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(canvas);

    let cx = -9999, cy = -9999, pvx = 0, lastX = 0, lastT = performance.now(), active = false;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const now = performance.now();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const v = ((x - lastX) / Math.max(now - lastT, 1)) * 1000;
      pvx = pvx * 0.6 + v * 0.4;
      lastX = x;
      lastT = now;
      cx = x;
      cy = y;
      active = y > -80 && y < H + 40;
    };
    const onLeave = () => { active = false; };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    const R = 120;
    let raf = 0;
    let t = 0;
    let prev = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - prev) / 1000, 1 / 30);
      prev = now;
      t += dt;
      pvx *= Math.exp(-6 * dt);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const windAmp = reduced ? 0.02 : 1;

      for (const tf of tufts) {
        const front = Math.sin(t * 0.9 - tf.x * 0.0045 + tf.y * 0.002);
        const gust = Math.pow(Math.max(0, front), 3) * 0.42;
        const swell = (Math.sin(t * 0.35 - tf.x * 0.0012) * 0.5 + 0.5) * 0.12;
        const flutter = Math.sin(t * 3.4 + tf.ph) * 0.045 + Math.sin(t * 5.1 + tf.ph * 2.3) * 0.02;
        let target = (0.06 + swell + gust + flutter) * windAmp;
        if (active) {
          const dx = tf.x - cx;
          const dy = (tf.y - tf.h * 0.5 - cy) * 1.3;
          const d = Math.hypot(dx, dy);
          if (d < R) {
            const f = 1 - d / R;
            target += Math.sign(dx || 1) * f * f * 1.15;
            target += Math.max(-0.6, Math.min(0.6, pvx * 0.0009)) * f;
          }
        }
        const acc = -tf.k * (tf.a - target) - 6.5 * tf.v;
        tf.v += acc * dt;
        tf.a += tf.v * dt;

        for (const bl of tf.blades) {
          const L = tf.h * bl.len;
          const tremble = reduced ? 0 : Math.sin(t * (4 + bl.len * 3) + tf.ph + bl.off * 9) * 0.05 * bl.len;
          const tip = bl.off + tf.a * (0.8 + bl.len * 0.5) + tremble;
          const mid = bl.off * 0.45 + tf.a * 0.35;
          const mx = tf.x + Math.sin(mid) * L * 0.5;
          const my = tf.y - Math.cos(mid) * L * 0.5;
          const tx = tf.x + Math.sin(mid) * L * 0.5 + Math.sin(tip) * L * 0.5;
          const ty = tf.y - Math.cos(mid) * L * 0.5 - Math.cos(tip) * L * 0.5;
          const w = bl.w;
          ctx.fillStyle = bl.col;
          ctx.beginPath();
          ctx.moveTo(tf.x - w / 2, tf.y + 2);
          ctx.quadraticCurveTo(mx - w * 0.45, my, tx, ty);
          ctx.quadraticCurveTo(mx + w * 0.45, my, tf.x + w / 2, tf.y + 2);
          ctx.closePath();
          ctx.fill();
        }
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [row, density, reduced]);

  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full" />;
}
