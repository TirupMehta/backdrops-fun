"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

/** A looping preview clip. It only loads and plays while it is near the viewport. */
export default function PreviewClip({
  slug,
  alt = "",
  className = "",
  fit = "cover",
  sizes = "(min-width: 1024px) 50vw, 100vw",
  eager = false,
}: {
  slug: string;
  /** Leave empty where the words beside it already say the same. */
  alt?: string;
  className?: string;
  fit?: "cover" | "contain";
  /** How wide the still is drawn, as in <img sizes>. */
  sizes?: string;
  /** For the picture a page opens on: fetched first instead of lazily. */
  eager?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Someone saving data gets the stills.
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let near = false;
    const play = () => {
      if (!near) return;
      // AV1 is less than half the size. H.264 is there for browsers without it.
      if (!el.src) el.src = `/previews/${slug}${el.canPlayType('video/mp4; codecs="av01.0.04M.10"') === "probably" ? ".av1" : ""}.mp4`;
      el.play().catch(() => {});
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (!near) el.pause();
        else if (document.readyState === "complete") play();
      },
      { rootMargin: "10% 0px" },
    );
    watch.observe(el);
    // Clips wait until the page itself has loaded.
    window.addEventListener("load", play);
    return () => {
      watch.disconnect();
      window.removeEventListener("load", play);
    };
  }, [slug]);

  const fill = `absolute inset-0 h-full w-full ${fit === "contain" ? "object-contain" : "object-cover"}`;
  return (
    <div className={`absolute inset-0 ${className}`}>
      {/* The still is loaded lazily and sized to the card. The clip paints over it once it has a frame. */}
      <Image src={`/previews/${slug}.jpg`} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className={fill} />
      <video ref={ref} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} className={fill} />
    </div>
  );
}
