"use client";

import Spectrum from "./scenes/Spectrum";

/**
 * Calypso — turquoise, salmon and cobalt cloud currents turn around anchored storm centres, with bright arcs running along the orange rings of a gas giant.
 *
 * One of seven Spectrum compositions from the same WebGL 2 shader. The camera
 * and every silhouette stay fixed; only the material inside them moves, on a
 * seamless six-second cycle. The pointer lights nearby detail.
 */
export default function Calypso({ className = "" }: { className?: string }) {
  return <Spectrum scene="Calypso" className={className} />;
}
