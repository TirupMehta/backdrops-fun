"use client";

import Ink from "./scenes/Ink";

/**
 * Event Horizon — a circular black void ringed by hundreds of broken elliptical ink strokes, the inner filaments orbiting three times for every outer one.
 *
 * One of four Black Ink scenes: white linework and monospaced glyphs on pure
 * black, in a seamless eight-second loop.
 */
export default function EventHorizon({ className = "" }: { className?: string }) {
  return <Ink scene={2} className={className} />;
}
