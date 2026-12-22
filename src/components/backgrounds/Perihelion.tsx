"use client";

import Spectrum from "./scenes/Spectrum";

/**
 * Perihelion — luminous grains stream through a fixed curl of powder-blue nebula, gold flecks tracing its copper edge while distant stars twinkle in place.
 *
 * One of seven Spectrum compositions from the same WebGL 2 shader. The camera
 * and every silhouette stay fixed; only the material inside them moves, on a
 * seamless six-second cycle. The pointer lights nearby detail.
 */
export default function Perihelion({ className = "" }: { className?: string }) {
  return <Spectrum scene="Perihelion" className={className} />;
}
