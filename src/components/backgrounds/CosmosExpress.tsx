"use client";

import Scene, { type CosmosMode } from "./scenes/CosmosExpress";

/**
 * Cosmos Express — a green train rolling through a meadow of cosmos flowers.
 * Her hero scene, with the day/night and sound controls taken out.
 *
 * Move the cursor across the flowers for a breeze; the scene is interactive,
 * so it is a background you can also play with.
 */
export default function CosmosExpress({
  mode = "light",
  className = "",
}: {
  /** "light" is day, "dark" is night. The engine tweens between them. */
  mode?: CosmosMode;
  className?: string;
}) {
  return (
    <Scene mode={mode} className={className} style={{ height: "100%", width: "100%" }} />
  );
}
