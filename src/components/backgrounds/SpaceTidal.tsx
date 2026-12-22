"use client";

import Scene from "./scenes/SpaceDither";

/**
 * Space Tidal — an asymmetric hairpin of star streams curling around a lone figure.
 *
 * One of four scenes from the same procedural pointillist engine, rendered with
 * an ordered dither on a 16:9 canvas. Resolution follows the box it is in, up to
 * 1440px wide, so a small tile stays cheap. The cursor draws a ring of sparks.
 */
export default function SpaceTidal({ className = "" }: { className?: string }) {
  return <Scene scene="tidal" className={className} />;
}
