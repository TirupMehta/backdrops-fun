"use client";

import Scene from "./scenes/DitherValley";

/**
 * Dither Valley — the valley from RewampUI's footer: two painted layers
 * (land with an alpha cut-out, sky behind it) reduced to sixteen inks by a
 * WebGL2 fragment shader with an ordered 8×8 Bayer dither.
 *
 * The legal row, the nav links, the time-of-day button and the wordmark are
 * all taken out, so what is left is the valley alone. The wordmark is painted
 * by the shader between the two layers rather than laid over them, so if you
 * want one back, pass `word` — it will rise from behind the ridge.
 *
 * What it still responds to:
 *   pointer — the dither resolves to single pixels under the cursor and
 *             re-coarsens behind it; grass leans away, butterflies come over
 *   click   — a ring travels out from the point and turns the hour:
 *             day → dusk → night
 *
 * Reduced motion gets a still frame. Without WebGL2 the two layers are
 * stacked as plain images. It only runs while on screen.
 *
 * Needs the two images in public/images/footer/.
 */
export default function DitherValley({
  word = "",
  landSrc = "/images/footer/valley-land.webp",
  skySrc = "/images/footer/valley-sky.webp",
  className = "",
}: {
  /** Empty by default. Set it to stand a lowercase, heavy mark behind the ridge. */
  word?: string;
  landSrc?: string;
  skySrc?: string;
  className?: string;
}) {
  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      <style>{CSS}</style>
      <Scene word={word} landSrc={landSrc} skySrc={skySrc} />
    </div>
  );
}

/* The inks, and the three elements the scene measures. Sixteen colours per
   hour, sampled from the painting; order runs dark to light, 0 is the bed at
   the foot of the scene, 4 the wordmark's shadow, 11/12/14 the butterflies,
   15 the highlights. */
const CSS = `
.g-dfoot {
  --g-dither-day:
    #1f3640 #2f5f55 #565a86 #7a7440 #3f6aa8 #a9873c #5a8bc8 #a3b83f
    #9a7fb8 #7fabda #dcd95c #f08a4b #e58aa8 #d0b4c4 #f9d7a6 #fff4e4;
  --g-dither-dusk:
    #24183a #3f3457 #5c4580 #7d5560 #6a4a93 #b86a4c #a060a2 #b07a54
    #b56a9e #d9809a #eaa45e #ff7a45 #f2718c #eb9b9b #ffc27d #ffe9c4;
  --g-dither-night:
    #070d1f #0f2233 #1b2350 #1d3640 #0f1a45 #34505a #16265c #2c5a62
    #3a4288 #24397c #4b8583 #6a6bb0 #5a56a8 #4a5aa0 #8c9fd6 #cfdcff;
  --g-dither-cell: 4px;

  position: absolute;
  inset: 0;
  isolation: isolate;
  overflow: hidden;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-weight: 900;
  -webkit-tap-highlight-color: transparent;
}

.g-dfoot-canvas {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  image-rendering: pixelated;
}

/* The scene measures this to keep the wordmark clear of the foot of the
   frame, and lays a flat bed under it. With the legal row gone there is
   nothing to seat, so it is one pixel tall and the painting runs to the edge. */
.g-dfoot-bar {
  position: absolute;
  inset: auto 0 0;
  height: 1px;
  pointer-events: none;
}

/* The fallback when WebGL2 is missing: the two layers, stacked. */
.g-dfoot-plain {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}
.g-dfoot-plain img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.g-dfoot-plain img:first-of-type { z-index: 0; }
.g-dfoot-plain img:last-of-type { z-index: 1; }
`;
