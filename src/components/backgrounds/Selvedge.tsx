"use client";

import Spectrum from "./scenes/Spectrum";

/**
 * Selvedge — a full pane of fluted glass. Wide folds of blue, white and peach light drift behind fixed vertical ribs, which bend and split them.
 *
 * Fills its parent at any size, so give the parent a height. The ribs stay
 * fixed and the light loops every six seconds. The pointer brightens the glass
 * nearby. Drawn by the WebGL 2 shader shared by the Spectrum scenes.
 */
export default function Selvedge({ className = "" }: { className?: string }) {
  return <Spectrum scene="Selvedge" fill className={className} />;
}
