"use client";

import Spectrum from "./scenes/Spectrum";

/**
 * Vesper — violet, vermilion and blue pigment curls into fine eddies beneath a molten orange planetary horizon.
 *
 * One of seven Spectrum compositions from the same WebGL 2 shader. The camera
 * and every silhouette stay fixed; only the material inside them moves, on a
 * seamless six-second cycle. The pointer lights nearby detail.
 */
export default function Vesper({ className = "" }: { className?: string }) {
  return <Spectrum scene="Vesper" className={className} />;
}
