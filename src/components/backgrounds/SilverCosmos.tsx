"use client";

import SilverGarden from "./scenes/SilverGarden";

/**
 * Silver Cosmos — one long-stemmed cosmos bloom bending in a faint breeze, printed entirely in silver italic digits.
 *
 * One of three Silver Garden pieces. The flowers are real geometry, lit and
 * then printed as a fixed grid of silver italic digits on black.
 */
export default function SilverCosmos({ className = "" }: { className?: string }) {
  return <SilverGarden scene={0} className={className} />;
}
