"use client";

import Scene from "./scenes/SpiralPines";

/**
 * Spiral Pines — a swirling emerald and violet night sky seen through pine
 * branches. Move the cursor to spin the vortices; tap for a shooting star.
 */
export default function SpiralPines({ className = "" }: { className?: string }) {
  return <Scene className={className} />;
}
