"use client";

import { useEffect, useRef } from "react";
import { drawInk } from "./BlackInk";

export type InkScene = 0 | 1 | 2 | 3;

/**
 * One Black Ink scene on a 16:9 canvas. It draws at 30fps, stops off screen and
 * on hidden tabs, and holds its opening frame under reduced motion.
 */
export default function Ink({ scene, className = "" }: { scene: InkScene; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    drawInk(ctx, scene, 0);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0,
      start = 0,
      last = 0,
      visible = true;
    function tick(now: number) {
      if (!start) start = now;
      if (now - last >= 32) {
        last = now;
        drawInk(ctx!, scene, ((now - start) / 8000) % 1);
      }
      id = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(id);
      id = 0;
      if (!visible || document.hidden || motion.matches) return;
      // Carry on from where the loop was, rather than jumping.
      start = performance.now() - ((last - start) % 8000 || 0);
      last = 0;
      id = requestAnimationFrame(tick);
    }
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    watch.observe(canvas);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      cancelAnimationFrame(id);
      watch.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [scene]);

  return (
    <canvas
      ref={ref}
      width={1920}
      height={1080}
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: "16 / 9", background: "#000" }}
    />
  );
}
