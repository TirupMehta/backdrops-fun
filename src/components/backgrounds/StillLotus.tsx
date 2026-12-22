"use client";

import SilverGarden from "./scenes/SilverGarden";

/**
 * Still Lotus — a lotus opening three tiers of pointed petals, its silver highlights mirrored in expanding ripples.
 *
 * One of three Silver Garden pieces. The flowers are real geometry, lit and
 * then printed as a fixed grid of silver italic digits on black.
 */
export default function StillLotus({ className = "" }: { className?: string }) {
  return <SilverGarden scene={2} className={className} />;
}
