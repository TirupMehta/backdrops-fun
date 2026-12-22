"use client";

import { useEffect, useRef, useState } from "react";
import { FlatGrass, FlatLandscape, SCENE } from "./scenes/FlatScene";
import LoadingCat from "./scenes/LoadingCat";

const clamp = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The box this scene is living in, so the cat never outgrows the meadow. */
function useBox(ref: React.RefObject<HTMLDivElement | null>) {
  const [box, setBox] = useState({ w: 1200, h: 760 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setBox({ w: width, h: height });
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref]);
  return box;
}

/**
 * Flat Meadow — her "still loading cat" 404 scene: flat sky, sailing clouds,
 * pointed trees, meadow bands and the cat sitting in the grass. The heading,
 * the copy, the Back Home button, the loading spinner and the giant 404 are
 * taken out.
 *
 * The cat is still live: its eyes follow the cursor, it blinks, it looks
 * around when you are idle, and clicking it changes its mood.
 */
export default function FlatMeadowCat({ className = "" }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const { w, h } = useBox(root);
  const k = Math.min(w / 1200, h / 760);
  const cat = clamp(64, 230 * k, 260);

  return (
    <div
      ref={root}
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{ background: SCENE.sky }}
    >
      <div className="absolute inset-0 z-[1]">
        <FlatLandscape />
      </div>

      {/* grass tufts behind the cat */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5]" style={{ height: h * 0.3 }}>
        <FlatGrass row="back" />
      </div>

      <div
        className="absolute left-1/2 z-10 -translate-x-1/2"
        style={{ bottom: clamp(10, h * 0.04, 40) }}
      >
        <LoadingCat size={cat} plain />
      </div>

      {/* short front tufts: just covers the paws */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20" style={{ height: h * 0.12 }}>
        <FlatGrass row="front" />
      </div>
    </div>
  );
}
