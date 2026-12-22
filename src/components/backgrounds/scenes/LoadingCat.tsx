/* eslint-disable react-hooks/refs -- ported from her own library, kept as written */
/**
 * "Still loading…" cat — her component, brought over as written.
 *
 * The cat's head turns, tilts and its eyes follow your cursor. It blinks,
 * looks around on its own when you're idle, purrs when you rest the cursor on
 * it, and every click gets a different emotion (happy, surprised, love, dizzy,
 * sleepy — click it too fast and it gets grumpy).
 *
 * Only change from the original: the 404 page around it is not included, so
 * this file is the cat alone.
 */

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useAnimationControls,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  AnimatePresence,
  type MotionValue,
} from 'framer-motion';

const FUR = '#0b0b0b';
const EYE = '#f2c94c';
const CHEEK = '#f29aa6';

export type Mood = 'normal' | 'happy' | 'surprised' | 'love' | 'dizzy' | 'sleepy' | 'angry';
const CLICK_CYCLE: Mood[] = ['happy', 'surprised', 'love', 'dizzy', 'sleepy'];
const MOOD_MS: Record<Mood, number> = {
  normal: 0, happy: 1700, surprised: 1500, love: 2200, dizzy: 2000, sleepy: 2600, angry: 2000,
};

/** iOS-style loading spinner: 8 spokes, the bright one steps around. */
function Spinner({ speed }: { speed: number }) {
  return (
    <g transform="translate(120 70)">
      <g style={{ animation: `cat-spin ${speed}s steps(8) infinite`, transformOrigin: 'center', transformBox: 'fill-box' }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={-1.8} y={-13} width={3.6} height={6.8} rx={1.8} fill="#fff" opacity={0.25 + (i / 7) * 0.75} transform={`rotate(${i * 45})`} />
        ))}
      </g>
    </g>
  );
}

const heartPath = (cx: number, cy: number, s = 1) =>
  `M${cx} ${cy + 9 * s} C${cx - 15 * s} ${cy - 1 * s} ${cx - 9 * s} ${cy - 13 * s} ${cx} ${cy - 5 * s} C${cx + 9 * s} ${cy - 13 * s} ${cx + 15 * s} ${cy - 1 * s} ${cx} ${cy + 9 * s} Z`;

function spiralPath(cx: number, cy: number) {
  let d = '';
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const a = t * Math.PI * 2 * 2.3;
    const r = 1 + t * 11;
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)} `;
  }
  return d;
}

/** jagged outline used for "fur standing on end" */
function spikyEllipse(cx: number, cy: number, rx: number, ry: number, n: number, depth: number) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + 0.13;
    const k = i % 2 ? 1 : 1 + depth * (0.8 + ((i * 37) % 7) / 20);
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)} `;
  }
  return d + 'Z';
}

const STAR = 'M0 -10 L2.7 -2.7 L10 0 L2.7 2.7 L0 10 L-2.7 2.7 L-10 0 L-2.7 -2.7 Z';

function OrbitStars() {
  const t = useMotionValue(0);
  useAnimationFrame((ms) => t.set(ms / 1000));
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <OrbitStar key={i} t={t} phase={(i / 3) * Math.PI * 2} />
      ))}
    </g>
  );
}

function OrbitStar({ t, phase }: { t: MotionValue<number>; phase: number }) {
  const x = useTransform(t, (v) => 120 + Math.cos(v * 4.2 + phase) * 62);
  const y = useTransform(t, (v) => 30 + Math.sin(v * 4.2 + phase) * 12);
  const sc = useTransform(t, (v) => 0.75 + (Math.sin(v * 4.2 + phase) + 1) * 0.2);
  const rot = useTransform(t, (v) => v * 220);
  return (
    <motion.g style={{ x, y }}>
      <motion.path d={STAR} fill="#f2c94c" stroke="#14263a" strokeWidth={0.8} style={{ scale: sc, rotate: rot }} />
    </motion.g>
  );
}

const fade = (on: boolean) => ({ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 });

function Eye({
  cx, side, scaleX, pupilX, pupilY, pupilScale, mood,
}: {
  cx: number;
  side: -1 | 1;
  scaleX: MotionValue<number>;
  pupilX: MotionValue<number>;
  pupilY: MotionValue<number>;
  pupilScale: MotionValue<number>;
  mood: Mood;
}) {
  const ring = mood === 'normal' || mood === 'surprised' || mood === 'angry';
  const t = { type: 'spring' as const, stiffness: 420, damping: 20 };
  const inner = side === -1 ? cx + 17 : cx - 17;
  const outer = side === -1 ? cx - 17 : cx + 17;
  return (
    <motion.g style={{ scaleX, originX: 0.5, originY: 0.5 }}>
      <motion.g animate={{ opacity: ring ? 1 : 0, scale: mood === 'surprised' ? 1.22 : ring ? 1 : 0.4 }} transition={t} style={{ originX: 0.5, originY: 0.5 }}>
        <circle cx={cx} cy={108} r={13} fill={EYE} />
        <motion.g animate={{ scale: mood === 'surprised' ? 0.55 : 1 }} transition={t} style={{ originX: 0.5, originY: 0.5 }}>
          <motion.circle cx={cx} cy={108} r={9} fill={FUR} style={{ x: pupilX, y: pupilY, scale: pupilScale }} />
        </motion.g>
      </motion.g>
      <motion.path
        d={`M${outer} 90 L${inner} 90 L${inner} ${108} L${outer} ${100} Z`}
        fill={FUR}
        initial={false}
        animate={{ opacity: mood === 'angry' ? 1 : 0, y: mood === 'angry' ? 0 : -14 }}
        transition={t}
      />
      <motion.path
        d={`M${cx - 11} 112 Q${cx} 98 ${cx + 11} 112`}
        fill="none" stroke={EYE} strokeWidth={4.2} strokeLinecap="round"
        initial={false}
        animate={{ pathLength: mood === 'happy' ? 1 : 0, opacity: mood === 'happy' ? 1 : 0 }}
        transition={{ duration: 0.22 }}
      />
      <motion.path
        d={`M${cx - 11} 108 Q${cx} 115 ${cx + 11} 108`}
        fill="none" stroke={EYE} strokeWidth={4} strokeLinecap="round"
        initial={false}
        animate={{ pathLength: mood === 'sleepy' ? 1 : 0, opacity: mood === 'sleepy' ? 1 : 0 }}
        transition={{ duration: 0.3 }}
      />
      <motion.path
        d={heartPath(cx, 108, 1.05)}
        fill={EYE}
        initial={false}
        animate={mood === 'love' ? { opacity: 1, scale: [1, 1.18, 1] } : { opacity: 0, scale: 0.5 }}
        transition={mood === 'love' ? { scale: { duration: 0.6, repeat: Infinity }, opacity: { duration: 0.15 } } : { duration: 0.15 }}
        style={{ originX: 0.5, originY: 0.5 }}
      />
      <motion.g initial={false} animate={fade(mood === 'dizzy')} transition={{ duration: 0.15 }} style={{ originX: 0.5, originY: 0.5 }}>
        <path
          d={spiralPath(cx, 108)}
          fill="none" stroke={EYE} strokeWidth={2.6} strokeLinecap="round"
          style={{ animation: 'cat-spin 0.7s linear infinite', transformBox: 'fill-box', transformOrigin: 'center' }}
        />
      </motion.g>
    </motion.g>
  );
}

type Particle = { id: number; kind: 'heart' | 'note' | 'bang' | 'star' | 'z' | 'anger'; x: number; delay: number; drift: number };

function ParticleGlyph({ kind }: { kind: Particle['kind'] }) {
  switch (kind) {
    case 'heart':
      return <svg width="22" height="22" viewBox="-12 -14 24 24"><path d={heartPath(0, 0, 0.8)} fill="#ff6b81" /></svg>;
    case 'star':
      return <svg width="20" height="20" viewBox="-10 -10 20 20"><path d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z" fill="#f2c94c" /></svg>;
    case 'anger':
      return (
        <svg width="28" height="28" viewBox="-14 -14 28 28" fill="none" stroke="#e5484d" strokeWidth="3.2" strokeLinecap="round">
          <path d="M-3 -11 Q-3 -3 -11 -3" />
          <path d="M3 -11 Q3 -3 11 -3" />
          <path d="M-3 11 Q-3 3 -11 3" />
          <path d="M3 11 Q3 3 11 3" />
        </svg>
      );
    case 'bang':
      return <span className="text-[34px] font-black leading-none text-neutral-950">!</span>;
    case 'note':
      return <span className="text-[22px] font-bold leading-none text-[#14263a]">♪</span>;
    case 'z':
      return <span className="text-[20px] font-extrabold italic leading-none text-[#14263a]">z</span>;
  }
}

export function LoadingCat({ size = 240, plain = false }: { size?: number; /** Leaves out the spinner, the question mark and the loading bubble. */ plain?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const reduced = useReducedMotion();

  const lookX = useMotionValue(0);
  const lookY = useMotionValue(0);
  const nearMV = useMotionValue(0);
  const nx = useSpring(lookX, { stiffness: 140, damping: 26, mass: 0.9 });
  const ny = useSpring(lookY, { stiffness: 140, damping: 26, mass: 0.9 });
  const near = useSpring(nearMV, { stiffness: 90, damping: 18 });

  const headX = useTransform(nx, (v) => v * 12);
  const headY = useTransform(ny, (v) => v * 9);
  const headRot = useTransform(nx, (v) => v * 11);
  const faceX = useTransform(nx, (v) => v * 17);
  const faceY = useTransform(ny, (v) => v * 15);
  const leftEyeSX = useTransform(nx, (v) => 1 - Math.max(0, -v) * 0.42);
  const rightEyeSX = useTransform(nx, (v) => 1 - Math.max(0, v) * 0.42);
  const eyesSY = useTransform(ny, (v) => 1 - Math.abs(v) * 0.18);
  const pupilX = useTransform(nx, (v) => v * 2.6);
  const pupilY = useTransform(ny, (v) => v * 2.2);
  const pupilScale = useTransform(near, (v) => 1 + v * 0.24);
  const leftEarRot = useTransform([nx, ny, near], ([x, y, n]: number[]) => -x * 7 + Math.min(0, y) * 5 + n * 4);
  const rightEarRot = useTransform([nx, ny, near], ([x, y, n]: number[]) => -x * 7 - Math.min(0, y) * 5 - n * 4);
  const bodySkew = useTransform(nx, (v) => v * -2.5);

  const blink = useAnimationControls();
  const hop = useAnimationControls();
  const headFx = useAnimationControls();
  const tailFlick = useAnimationControls();
  const earL = useAnimationControls();
  const earR = useAnimationControls();
  const [bubble, setBubble] = useState<string | null>(null);
  const [petting, setPetting] = useState(false);
  const [confused, setConfused] = useState(true);
  const [emotion, setEmotion] = useState<Mood | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);

  const mood: Mood = emotion ?? (petting ? 'happy' : 'normal');
  const spinnerSpeed = mood === 'dizzy' || mood === 'surprised' || mood === 'angry' ? 0.3 : mood === 'sleepy' ? 2.4 : 0.9;

  useEffect(() => {
    let lastMove = 0;
    let lastX = 0, lastY = 0, lastT = 0, lastFlick = 0;
    const onMove = (e: PointerEvent) => {
      const svg = ref.current;
      if (!svg) return;
      const r = svg.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.4;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      lookX.set(Math.tanh(dx / 260));
      lookY.set(Math.tanh(dy / 240));
      nearMV.set(Math.max(0, 1 - Math.hypot(dx, dy) / 380));

      const now = performance.now();
      const speed = Math.hypot(e.clientX - lastX, e.clientY - lastY) / Math.max(now - lastT, 1);
      if (speed > 2.2 && now - lastFlick > 900 && !reduced) {
        lastFlick = now;
        tailFlick.start({ rotate: [0, -16, 7, -3, 0], transition: { duration: 0.6, ease: 'easeOut' } });
      }
      lastX = e.clientX; lastY = e.clientY; lastT = now; lastMove = now;
      setConfused(false);
    };
    const idle = window.setInterval(() => {
      if (performance.now() - lastMove < 3500) return;
      setConfused(true);
      lookX.set((Math.random() * 2 - 1) * 0.9);
      lookY.set((Math.random() * 2 - 1) * 0.7);
      nearMV.set(0);
    }, 2200);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.clearInterval(idle);
    };
  }, [lookX, lookY, nearMV, tailFlick, reduced]);

  const emotionRef = useRef<Mood | null>(null);
  emotionRef.current = emotion;
  useEffect(() => {
    if (reduced) return;
    let t1: number, t2: number;
    const blinkLoop = () => {
      t1 = window.setTimeout(async () => {
        if (!emotionRef.current) {
          await blink.start({ scaleY: [1, 0.08, 1], transition: { duration: 0.18, times: [0, 0.45, 1] } });
          if (Math.random() < 0.25) await blink.start({ scaleY: [1, 0.08, 1], transition: { duration: 0.16 } });
        }
        blinkLoop();
      }, 2200 + Math.random() * 3200);
    };
    const earLoop = () => {
      t2 = window.setTimeout(() => {
        if (!emotionRef.current) {
          const left = Math.random() < 0.5;
          (left ? earL : earR).start({ rotate: left ? [0, -14, 3, -6, 0] : [0, 14, -3, 6, 0], transition: { duration: 0.45, ease: 'easeOut' } });
        }
        earLoop();
      }, 3000 + Math.random() * 4000);
    };
    blinkLoop();
    earLoop();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [blink, earL, earR, reduced]);

  const petTimer = useRef<number>(0);
  const onEnter = () => {
    petTimer.current = window.setTimeout(() => {
      if (emotionRef.current) return;
      setPetting(true);
      setBubble('prrrr…');
    }, 450);
  };
  const onLeave = () => {
    window.clearTimeout(petTimer.current);
    setPetting(false);
    setBubble((b) => (b === 'prrrr…' ? null : b));
  };

  const cycleIdx = useRef(0);
  const clicks = useRef<number[]>([]);
  const endTimer = useRef<number>(0);
  const pid = useRef(0);

  const burst = (kind: Particle['kind'], n: number, spread = 70) => {
    const fresh: Particle[] = Array.from({ length: n }, (_, i) => ({
      id: ++pid.current,
      kind,
      x: (Math.random() - 0.5) * spread,
      delay: i * 0.12 + Math.random() * 0.08,
      drift: (Math.random() - 0.5) * 40,
    }));
    setParticles((p) => [...p, ...fresh]);
    window.setTimeout(() => setParticles((p) => p.filter((q) => !fresh.includes(q))), 2600);
  };

  const react = (m: Mood) => {
    setEmotion(m);
    setPetting(false);
    setConfused(false);
    setBubble(null);
    window.clearTimeout(endTimer.current);
    endTimer.current = window.setTimeout(() => {
      setEmotion(null);
      const ease = { duration: 0.35, ease: 'easeOut' as const };
      headFx.start({ x: 0, y: 0, rotate: 0, transition: ease });
      earL.start({ rotate: 0, scaleY: 1, transition: ease });
      earR.start({ rotate: 0, scaleY: 1, transition: ease });
    }, MOOD_MS[m]);

    if (reduced) return;
    const snap = { duration: 0.12, ease: 'easeOut' as const };
    switch (m) {
      case 'happy':
        burst('note', 3);
        tailFlick.start({ rotate: [0, -12, 8, -12, 8, -6, 0], transition: { duration: 1.1, ease: 'easeInOut' } });
        break;
      case 'surprised':
        burst('bang', 1, 0);
        if (!plain) setBubble('still loading…');
        window.setTimeout(() => setBubble((b) => (b === 'still loading…' ? null : b)), 1500);
        earL.start({ rotate: 8, scaleY: 1.18, transition: snap });
        earR.start({ rotate: -8, scaleY: 1.18, transition: snap });
        headFx.start({ y: -4, transition: snap });
        break;
      case 'love':
        burst('heart', 6, 90);
        headFx.start({ rotate: [0, -7, 7, -6, 6, 0], transition: { duration: 2, ease: 'easeInOut' } });
        tailFlick.start({ rotate: [0, -8, 6, -8, 6, 0], transition: { duration: 1.6, ease: 'easeInOut' } });
        break;
      case 'dizzy':
        headFx.start({
          rotate: [0, 10, -9, 8, -6, 4, 0],
          x: [0, 4, -4, 3, -3, 1, 0],
          transition: { duration: 1.9, ease: 'easeInOut' },
        });
        break;
      case 'sleepy':
        burst('z', 3, 30);
        headFx.start({ y: 8, rotate: -6, transition: { duration: 0.9, ease: 'easeInOut' } });
        earL.start({ rotate: -10, transition: { duration: 0.9 } });
        earR.start({ rotate: 10, transition: { duration: 0.9 } });
        break;
      case 'angry':
        setParticles([]);
        burst('anger', 1, 0);
        earL.start({ rotate: -32, scaleY: 0.85, transition: snap });
        earR.start({ rotate: 32, scaleY: 0.85, transition: snap });
        tailFlick.start({ rotate: [0, -14, 10, -14, 10, -6, 0], transition: { duration: 0.8 } });
        hop.start({ x: [0, -3, 3, -3, 3, -2, 2, 0], transition: { duration: 0.45 } });
        break;
    }
  };

  const onPoke = () => {
    window.clearTimeout(petTimer.current);
    const now = performance.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 1800), now];
    if (clicks.current.length >= 4) {
      clicks.current = [];
      react('angry');
      return;
    }
    const m = CLICK_CYCLE[cycleIdx.current % CLICK_CYCLE.length];
    cycleIdx.current++;
    react(m);
  };

  const showCheeks = mood === 'happy' || mood === 'love';
  const puffed = mood === 'surprised' || mood === 'angry';
  const furSnap = { duration: 0.12, ease: 'easeOut' as const };

  return (
    <div className="relative select-none" style={{ width: size, height: size * (260 / 240) }}>
      <style>{`@keyframes cat-spin { to { transform: rotate(360deg); } }`}</style>

      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[6%] h-0 w-0">
        <AnimatePresence>
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute -translate-x-1/2"
              style={{ left: p.x }}
              initial={{ opacity: 0, y: 10, scale: 0.4 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: p.kind === 'bang' || p.kind === 'anger' ? [-10, -38, -40, -44] : [10, -40, -80, -110],
                x: p.kind === 'z' ? [0, 12, -6, 18] : [0, p.drift * 0.4, p.drift, p.drift * 1.2],
                scale: p.kind === 'bang' || p.kind === 'anger' ? [0.4, 1.3, 1, 1] : [0.4, 1, 1, 0.9],
                rotate: p.kind === 'star' ? [0, 90, 180, 270] : 0,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: p.kind === 'z' ? 2.2 : 1.5, delay: p.delay, ease: 'easeOut', times: [0, 0.2, 0.7, 1] }}
            >
              <ParticleGlyph kind={p.kind} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {!plain && confused && !bubble && !emotion && (
          <motion.div
            key="q"
            aria-hidden
            className="pointer-events-none absolute left-1/2 font-black leading-none text-neutral-950"
            style={{ top: -size * 0.2, fontSize: size * 0.2, marginLeft: -size * 0.03 }}
            initial={{ opacity: 0, y: 10, scale: 0.6, rotate: -10 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: [6, -4, 6] }}
            exit={{ opacity: 0, y: -8, scale: 0.7 }}
            transition={{
              opacity: { duration: 0.2 },
              scale: { duration: 0.2, ease: 'easeOut' },
              y: { duration: 0.2 },
              rotate: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
            }}
          >
            ?
          </motion.div>
        )}
        {bubble && (
          <motion.div
            key={bubble}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="pointer-events-none absolute -top-4 left-[70%] whitespace-nowrap rounded-xl border border-black/10 bg-white px-3 py-1.5 text-[13px] font-medium text-neutral-800 shadow-sm"
          >
            {bubble}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.svg
        ref={ref}
        viewBox="0 0 240 260"
        width="100%"
        height="100%"
        className="cursor-pointer overflow-visible"
        onClick={onPoke}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        role="img"
        aria-label={plain ? 'A black cat. Click it to see how it feels.' : 'A black cat with a loading spinner on its head. Click it to see how it feels.'}
        animate={hop}
        style={{ originX: 0.5, originY: 1 }}
      >
        <motion.g
          animate={petting && !emotion && !reduced ? { x: [0, -0.7, 0.7, -0.5, 0.5, 0] } : { x: 0 }}
          transition={petting ? { duration: 0.18, repeat: Infinity } : { duration: 0.1 }}
        >
          <motion.g animate={tailFlick} style={{ originX: 0, originY: 0.8 }}>
            <motion.g initial={false} animate={{ scaleY: puffed ? 2.3 : 1 }} transition={furSnap} style={{ originX: 0, originY: 1 }}>
              <motion.path
                d="M150 249 C186 251 214 247 234 241 C239 239 238 235 232 235 C208 237 180 240 150 240 Z"
                fill={FUR}
                style={{ originX: 0, originY: 0.8 }}
                animate={reduced ? undefined : { rotate: [0, -4, 1, -2, 0], scaleX: [1, 0.96, 1.02, 0.98, 1] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.g>
          </motion.g>

          <motion.path
            d={spikyEllipse(120, 196, 66, 56, 22, 0.17)}
            fill={FUR}
            initial={false}
            animate={{ opacity: puffed ? 1 : 0, scale: puffed ? 1 : 0.88 }}
            transition={furSnap}
            style={{ originX: 0.5, originY: 0.5 }}
          />
          <motion.path
            d="M74 250 C46 250 44 206 57 170 C67 145 88 134 120 134 C152 134 173 145 183 170 C196 206 194 250 166 250 Z"
            fill={FUR}
            style={{ skewX: bodySkew, originX: 0.5, originY: 1 }}
            animate={reduced ? undefined : { scaleY: [1, 1.014, 1] }}
            transition={{ duration: petting || mood === 'sleepy' ? 1.8 : 3.6, repeat: Infinity, ease: 'easeInOut' }}
          />

          <motion.g style={{ x: headX, y: headY, rotate: headRot, originX: 0.5, originY: 1 }}>
            <motion.g animate={headFx} style={{ originX: 0.5, originY: 1 }}>
              <ellipse cx={120} cy={142} rx={40} ry={16} fill={FUR} />
              <motion.path
                d={spikyEllipse(120, 98, 68, 57, 20, 0.16)}
                fill={FUR}
                initial={false}
                animate={{ opacity: puffed ? 1 : 0, scale: puffed ? 1 : 0.88 }}
                transition={furSnap}
                style={{ originX: 0.5, originY: 0.5 }}
              />
              <motion.g animate={earL} style={{ originX: 0.6, originY: 1 }}>
                <motion.path
                  d="M64 84 C54 56 60 28 72 12 C76 8 81 8 85 12 C97 26 108 44 114 58 Z"
                  fill={FUR}
                  style={{ rotate: leftEarRot, originX: 0.6, originY: 1 }}
                />
              </motion.g>
              <motion.g animate={earR} style={{ originX: 0.4, originY: 1 }}>
                <motion.path
                  d="M176 84 C186 56 180 28 168 12 C164 8 159 8 155 12 C143 26 132 44 126 58 Z"
                  fill={FUR}
                  style={{ rotate: rightEarRot, originX: 0.4, originY: 1 }}
                />
              </motion.g>
              <ellipse cx={120} cy={96} rx={66} ry={56} fill={FUR} />

              <defs>
                <clipPath id="cat-face-clip">
                  <ellipse cx={120} cy={96} rx={64} ry={54} />
                </clipPath>
              </defs>
              <g clipPath="url(#cat-face-clip)">
                <motion.g style={{ x: faceX, y: faceY }}>
                  {plain ? null : <Spinner speed={spinnerSpeed} />}
                  <motion.g initial={false} animate={{ opacity: showCheeks ? 0.75 : 0 }} transition={{ duration: 0.25 }}>
                    <ellipse cx={82} cy={124} rx={9} ry={5} fill={CHEEK} />
                    <ellipse cx={158} cy={124} rx={9} ry={5} fill={CHEEK} />
                  </motion.g>
                  <motion.g animate={blink} style={{ originX: 0.5, originY: 0.5 }}>
                    <motion.g style={{ scaleY: eyesSY, originX: 0.5, originY: 0.5 }}>
                      <Eye cx={97} side={-1} scaleX={leftEyeSX} pupilX={pupilX} pupilY={pupilY} pupilScale={pupilScale} mood={mood} />
                      <Eye cx={143} side={1} scaleX={rightEyeSX} pupilX={pupilX} pupilY={pupilY} pupilScale={pupilScale} mood={mood} />
                    </motion.g>
                  </motion.g>
                  <motion.path
                    d="M110 127 Q115 133 120 127 Q125 133 130 127"
                    fill="none" stroke={CHEEK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"
                    initial={false} animate={{ opacity: mood === 'happy' || mood === 'love' ? 1 : 0 }} transition={{ duration: 0.15 }}
                  />
                  <motion.ellipse
                    cx={120} cy={131} rx={4.2} ry={5.4} fill={CHEEK}
                    initial={false} animate={{ opacity: mood === 'surprised' ? 1 : 0, scale: mood === 'surprised' ? 1 : 0.3 }}
                    transition={{ duration: 0.12 }} style={{ originX: 0.5, originY: 0.5 }}
                  />
                  <motion.g initial={false} animate={{ opacity: mood === 'angry' ? 1 : 0, scaleY: mood === 'angry' ? 1 : 0.2 }} transition={{ duration: 0.12 }} style={{ originX: 0.5, originY: 0 }}>
                    <path d="M107 125 Q120 145 133 125 Q120 129 107 125 Z" fill="#d9566a" />
                    <path d="M110.5 126 L114.5 126.6 L112.2 133 Z" fill="#fff" />
                    <path d="M129.5 126 L125.5 126.6 L127.8 133 Z" fill="#fff" />
                  </motion.g>
                  <motion.path
                    d="M107 129 Q110.5 125 114 129 Q117.5 133 121 129 Q124.5 125 128 129 Q131.5 133 134 129"
                    fill="none" stroke={CHEEK} strokeWidth={2.4} strokeLinecap="round"
                    initial={false} animate={{ opacity: mood === 'dizzy' ? 1 : 0 }} transition={{ duration: 0.15 }}
                  />
                  {mood === 'sleepy' && (
                    <motion.g
                      initial={{ scale: 0.2, opacity: 0 }}
                      animate={{ scale: [0.25, 1, 0.25], opacity: 1 }}
                      transition={{ scale: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.3 } }}
                      style={{ originX: 0, originY: 0.5 }}
                    >
                      <circle cx={137} cy={124} r={11} fill="rgba(205,232,255,0.55)" stroke="#e8f4ff" strokeWidth={1.4} />
                      <ellipse cx={133} cy={119} rx={3} ry={2} fill="#fff" opacity={0.85} />
                    </motion.g>
                  )}
                </motion.g>
              </g>
              {mood === 'dizzy' && !reduced && <OrbitStars />}
            </motion.g>
          </motion.g>
        </motion.g>
      </motion.svg>
    </div>
  );
}

export default LoadingCat;
