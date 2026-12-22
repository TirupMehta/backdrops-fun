"use client";

import { motion, useReducedMotion } from "framer-motion";
import Meadow, { PALETTES } from "./scenes/Meadow";

const BUTTERFLIES = [
  { left: "62%", top: "18%", hue: "#f3d36b", size: 30, dur: 19, delay: 0 },
  { left: "18%", top: "58%", hue: "#9fd4c9", size: 22, dur: 23, delay: 2 },
  { left: "74%", top: "52%", hue: "#e9e27a", size: 26, dur: 17, delay: 1 },
  { left: "35%", top: "66%", hue: "#f2b37a", size: 18, dur: 21, delay: 3 },
];

function Butterfly({ hue, size, flip }: { hue: string; size: number; flip?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      style={{ transform: flip ? "scaleX(-1)" : undefined, overflow: "visible" }}
    >
      <motion.g
        style={{ originX: "20px", originY: "20px" }}
        animate={{ scaleX: [1, 0.25, 1] }}
        transition={{ duration: 0.28, repeat: Infinity, ease: "easeInOut" }}
      >
        <path d="M20 20 C12 4, 2 6, 4 16 C5 22, 14 22, 20 20Z" fill={hue} opacity={0.9} />
        <path d="M20 20 C28 4, 38 6, 36 16 C35 22, 26 22, 20 20Z" fill={hue} opacity={0.9} />
        <path d="M20 21 C14 24, 8 32, 13 33 C17 34, 19 27, 20 21Z" fill={hue} opacity={0.75} />
        <path d="M20 21 C26 24, 32 32, 27 33 C23 34, 21 27, 20 21Z" fill={hue} opacity={0.75} />
      </motion.g>
      <rect x="19.2" y="13" width="1.6" height="15" rx="0.8" fill="#4b4a2f" />
    </svg>
  );
}

/**
 * Grass Footer — the meadow that closes her portfolio, with the links,
 * the copyright line and the tagline taken out. The butterflies stay.
 */
export default function GrassFooter({
  background = "#ffffff",
  bladeCount = 14000,
  flowers = false,
  showButterflies = true,
  className = "",
}: {
  background?: string;
  /** The full-page original runs 80,000. */
  bladeCount?: number;
  flowers?: boolean;
  showButterflies?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`} style={{ background }}>
      {showButterflies && !reduced ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          {BUTTERFLIES.map((b, i) => (
            <motion.div
              key={b.left}
              className="absolute"
              style={{ left: b.left, top: b.top, filter: "drop-shadow(0 2px 2px rgba(0,0,0,.12))" }}
              animate={{
                x: [0, 60, 20, -50, -10, 0],
                y: [0, -30, -60, -20, 25, 0],
                rotate: [0, 12, -8, 10, -6, 0],
              }}
              transition={{ duration: b.dur, delay: b.delay, repeat: Infinity, ease: "easeInOut" }}
            >
              <Butterfly hue={b.hue} size={b.size * 0.7} flip={i % 2 === 1} />
            </motion.div>
          ))}
        </div>
      ) : null}

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[62%]"
        style={{
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 22%)",
          maskImage: "linear-gradient(to bottom, transparent 0%, #000 22%)",
        }}
      >
        <Meadow
          background={background}
          palette={PALETTES.fresh}
          quality="light"
          bladeCount={bladeCount}
          flowerCount={flowers ? 6 : 0}
          sprigCount={flowers ? 14 : 0}
        />
      </div>
    </div>
  );
}
