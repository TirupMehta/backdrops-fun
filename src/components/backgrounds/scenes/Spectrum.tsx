"use client";

import { useEffect, useRef } from "react";
import { mount, type Scene } from "./SpectrumFlow";

/**
 * One Spectrum composition on a 16:9 canvas, or filling its box with `fill`. It needs WebGL 2; without it the
 * canvas is left on the scene's own background colour rather than throwing.
 */
export default function Spectrum({ scene, fill = false, className = "" }: { scene: Scene; fill?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    try {
      return mount(canvas, scene, fill);
    } catch {
      /* no WebGL 2 here */
    }
  }, [scene, fill]);

  return (
    <canvas
      ref={ref}
      width={1920}
      height={1080}
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", ...(fill ? { height: "100%" } : { height: "auto", aspectRatio: "16 / 9" }) }}
    />
  );
}
