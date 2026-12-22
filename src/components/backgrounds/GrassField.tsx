"use client";

import Meadow, { PALETTES } from "./scenes/Meadow";

const PAPER = "#f7f6f3";

/**
 * Grass Field — the meadow from her "touch some grass" 404, on its paper-and-
 * noise ground, with the heading, the copy, the Back Home button and the giant
 * 404 taken out.
 *
 * Run your cursor through it; the blades part around the pointer.
 */
export default function GrassField({
  bladeCount = 14000,
  background = PAPER,
  className = "",
}: {
  /** The full-page original runs 85,000. A card does not need them. */
  bladeCount?: number;
  background?: string;
  className?: string;
}) {
  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{
        background,
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .035 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
      }}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-[62%]"
        style={{
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 18%)",
          maskImage: "linear-gradient(to bottom, transparent 0%, #000 18%)",
        }}
      >
        <Meadow
          background={background}
          palette={PALETTES.meadow}
          quality="light"
          bladeCount={bladeCount}
          flowerCount={7}
          sprigCount={22}
          tuftiness={0.85}
          windStrength={0.6}
        />
      </div>
    </div>
  );
}
