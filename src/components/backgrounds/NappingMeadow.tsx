"use client";

import Scene from "./scenes/NappingMeadow";

/**
 * Napping Meadow — a painted canvas meadow with a sleeping cat in it.
 * Her "taking a nap" 404, with the 404 mark, the copy, the Back home button
 * and the music/purr/motion controls taken out.
 *
 * The engine throttles itself to 30fps and stops when the tab is hidden.
 */
export default function NappingMeadow({ className = "" }: { className?: string }) {
  return (
    <div className={`absolute inset-0 ${className}`}>
      <Scene />
    </div>
  );
}
