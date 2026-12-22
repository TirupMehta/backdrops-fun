"use client";

import DotScenes from "./scenes/DotScenes";

/**
 * Emberwave — a thick scarlet and vermilion wave rolling across a matrix of 128 × 72 round, convex lights, with an amber crest and burgundy folds behind it.
 *
 * One of three Dot Scenes from the same engine. The lattice never moves; only the
 * colour sampled at each cell does. An eight-second seamless loop on a 16:9 canvas.
 */
export default function Emberwave({ className = "" }: { className?: string }) {
  return <DotScenes scene="Emberwave" className={className} />;
}
