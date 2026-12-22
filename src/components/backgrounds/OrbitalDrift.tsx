"use client";

import Scene from "./scenes/OrbitalDither";

/**
 * Orbital Drift — a wide ring of drifting ice, a lone figure standing at its edge.
 *
 * One of three scenes from the same procedural pointillist engine, rendered with
 * an ordered dither on a 16:9 canvas. Resolution follows the box it is in, up to
 * 1440px wide. The cursor draws a ring of sparks.
 */
export default function OrbitalDrift({ className = "" }: { className?: string }) {
  return <Scene scene="drift" className={className} />;
}
