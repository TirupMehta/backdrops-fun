"use client";

import Scene from "./scenes/MoonMeadow";

/**
 * Moon Meadow — moonlight over a voxel wildflower meadow and floating islands.
 * Flowers sway in the wind and bend away from the cursor.
 */
export default function MoonMeadow({ className = "" }: { className?: string }) {
  return <Scene className={className} />;
}
