"use client";

import SilverGarden from "./scenes/SilverGarden";

/**
 * Twin Poppies — two cupped poppies leaning on curved stems, the shorter one answering the breeze a moment later.
 *
 * One of three Silver Garden pieces. The flowers are real geometry, lit and
 * then printed as a fixed grid of silver italic digits on black.
 */
export default function TwinPoppies({ className = "" }: { className?: string }) {
  return <SilverGarden scene={1} className={className} />;
}
