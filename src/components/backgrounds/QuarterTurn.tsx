"use client";

import Ink from "./scenes/Ink";

/**
 * Quarter Turn — a 3x3x3 puzzle cube in a tilted three-quarter view, turning one whole layer at a time with a crisp alignment and a short pause.
 *
 * One of four Black Ink scenes: white linework and monospaced glyphs on pure
 * black, in a seamless eight-second loop.
 */
export default function QuarterTurn({ className = "" }: { className?: string }) {
  return <Ink scene={1} className={className} />;
}
