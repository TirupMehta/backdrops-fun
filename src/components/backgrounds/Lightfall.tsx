"use client";

import { useEffect, useRef } from "react";
import { mount } from "./scenes/Lightfall.mjs";

/**
 * Lightfall — a warm near-black star field behind a selective red and blue
 * crescent, bending soft bands of colour into a fine point.
 */
export default function Lightfall({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => mount(ref.current!, 0, 1, 1), []);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      className={className}
      style={{ display: "block", width: "100%", aspectRatio: "16 / 9", background: "#080809" }}
    />
  );
}
