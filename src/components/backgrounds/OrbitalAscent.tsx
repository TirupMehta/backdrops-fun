"use client";

import { useEffect, useRef } from "react";
import { mountAscent } from "./scenes/Ascent";

/**
 * Orbital Ascent — a craft climbing away from a sunlit planet, twin exhaust cones streaming behind it.
 *
 * One WebGL 2 shader on a 16:9 canvas, drawn at the screen's own resolution up
 * to 2880px wide. It loops every twelve seconds. The cursor scatters sparks.
 */
export default function OrbitalAscent({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => (ref.current ? mountAscent(ref.current) : undefined), []);
  return (
    <canvas
      ref={ref}
      width={1920}
      height={1080}
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: "16 / 9", pointerEvents: "none", background: "#000" }}
    />
  );
}
