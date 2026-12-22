"use client";

import Scene from "./scenes/CloverSky";

/**
 * Clover Sky — sunlight through clover and pink and white flowers, seen from the ground.
 * Leaves bend with the cursor and ripple outward on a tap. Needs no files beyond this one
 * and its scene (the sky and the leaf sheet are embedded).
 */
export default function CloverSky({ className = "" }: { className?: string }) {
  return <Scene className={className} />;
}
