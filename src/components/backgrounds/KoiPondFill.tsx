"use client";

import KoiPond from "./KoiPond";

/** Koi Pond sized to its container instead of the viewport. */
export default function KoiPondFill({ className = "" }: { className?: string }) {
  return <KoiPond className={className} style={{ height: "100%" }} />;
}
