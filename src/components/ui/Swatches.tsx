"use client";

import { useEffect, useState } from "react";

/** The five most common colours in a preview image, grouped into coarse buckets. */
function dominant(img: HTMLImageElement): string[] {
  const c = document.createElement("canvas");
  c.width = 48;
  c.height = 27;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  const buckets = new Map<string, [number, number, number, number]>();
  for (let i = 0; i < data.length; i += 4) {
    const key = `${data[i] >> 6}-${data[i + 1] >> 6}-${data[i + 2] >> 6}`;
    const b = buckets.get(key) ?? [0, 0, 0, 0];
    buckets.set(key, [b[0] + data[i], b[1] + data[i + 1], b[2] + data[i + 2], b[3] + 1]);
  }
  return [...buckets.values()]
    .sort((a, b) => b[3] - a[3])
    .slice(0, 5)
    .map(([r, g, b, n]) => `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})`);
}

export default function Swatches({ slug }: { slug: string }) {
  const [colors, setColors] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    const img = new Image();
    img.onload = () => live && setColors(dominant(img));
    // The same small copy the page already uses elsewhere is plenty for this.
    img.src = `/_next/image?url=${encodeURIComponent(`/previews/${slug}.jpg`)}&w=128&q=75`;
    return () => {
      live = false;
    };
  }, [slug]);

  return (
    <span className="flex h-5 -space-x-1.5" aria-hidden="true">
      {colors.map((c) => (
        <span key={c} className="h-5 w-5 rounded-full border border-white/25" style={{ background: c }} />
      ))}
    </span>
  );
}
