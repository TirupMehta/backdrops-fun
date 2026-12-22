"use client";

import DotScenes from "./scenes/DotScenes";

/**
 * Sunstitch — an embroidered landscape on 192 × 108 square stitches: a copper cumulus and a dark blue cloud drifting over a teal sky, gold and scarlet streaks, and a rippling meadow.
 *
 * One of three Dot Scenes from the same engine. The lattice never moves; only the
 * colour sampled at each cell does. An eight-second seamless loop on a 16:9 canvas.
 */
export default function Sunstitch({ className = "" }: { className?: string }) {
  return <DotScenes scene="Sunstitch" className={className} />;
}
