"use client";

import { MoonlitCumulus as Scene } from "./scenes/Clouds";

/**
 * Moonlit Cumulus — towering silver cumulus curling in under a sparse star
 * field, with one quiet meteor, in black and white.
 */
export default function MoonlitCumulus({ className }: { className?: string }) {
  return <Scene className={className} />;
}
