"use client";

import { useEffect, useRef } from "react";
import { garden, HEIGHT, WIDTH } from "./SilverGardenLoom";

export type GardenScene = 0 | 1 | 2;

/**
 * One Silver Garden flower on a 16:9 canvas. It draws at 30fps, stops off
 * screen and on hidden tabs, and holds its opening frame under reduced motion.
 */
export default function SilverGarden({ scene, className = "" }: { scene: GardenScene; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;
    const render = garden();
    const frame = new ImageData(render(scene, 0), WIDTH, HEIGHT);
    ctx.putImageData(frame, 0, 0);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0,
      last = 0,
      elapsed = 0,
      visible = true;
    function tick(now: number) {
      if (!last) last = now;
      if (now - last >= 32) {
        elapsed += now - last;
        last = now;
        render(scene, (elapsed / 8000) % 1);
        ctx!.putImageData(frame, 0, 0);
      }
      id = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(id);
      id = 0;
      if (!visible || document.hidden || motion.matches) return;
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
      width={WIDTH}
      height={HEIGHT}
      aria-hidden="true"
      className={className}
      style={{ display: "block", width: "100%", height: "auto", aspectRatio: "16 / 9", background: "#000" }}
    />
  );
}
