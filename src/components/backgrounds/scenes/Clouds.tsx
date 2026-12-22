"use client";

import { useEffect, useRef } from "react";
import { mount } from "./Cumulus.mjs";

function Clouds({ lake, className }: { lake: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => mount(ref.current!, lake, { speed: 1, strength: 1, resolution: 960 }), [lake]);
  return (
    <canvas
      aria-hidden="true"
      ref={ref}
      className={className}
      style={{ display: "block", width: "100%", aspectRatio: "16 / 9", background: "#070708" }}
    />
  );
}

export function CumulusLake({ className }: { className?: string }) {
  return <Clouds lake className={className} />;
}

export function MoonlitCumulus({ className }: { className?: string }) {
  return <Clouds lake={false} className={className} />;
}
