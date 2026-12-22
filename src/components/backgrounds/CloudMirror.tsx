"use client";

import { useEffect, useRef } from "react";
import { mount } from "./scenes/CloudMirror.mjs";

/**
 * Cloud Mirror — a tree on a low ochre bank below a towering cloud, reflected
 * with irregular water ripples in a dark lake.
 */
export default function CloudMirror({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => mount(ref.current!, 2, 1, 1), []);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      className={className}
      style={{ display: "block", width: "100%", aspectRatio: "16 / 9", background: "#080809" }}
    />
  );
}
