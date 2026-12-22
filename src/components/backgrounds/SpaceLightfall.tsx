"use client";

import Scene from "./scenes/SpaceDither";

/**
 * Space Lightfall — cascades of blue light spilling over a ridge into a starlit valley.
 *
 * One of four scenes from the same procedural pointillist engine, rendered with
 * an ordered dither on a 16:9 canvas. Resolution follows the box it is in, up to
 * 1440px wide, so a small tile stays cheap. The cursor draws a ring of sparks.
 */
export default function SpaceLightfall({ className = "" }: { className?: string }) {
  return <Scene scene="lightfall" className={className} />;
}
