"use client";

import Spectrum from "./scenes/Spectrum";

/**
 * Lucent — white, cyan and amber highlights slide across the inner surface of a fixed clear glass crest.
 *
 * One of seven Spectrum compositions from the same WebGL 2 shader. The camera
 * and every silhouette stay fixed; only the material inside them moves, on a
 * seamless six-second cycle. The pointer lights nearby detail.
 */
export default function Lucent({ className = "" }: { className?: string }) {
  return <Spectrum scene="Lucent" className={className} />;
}
