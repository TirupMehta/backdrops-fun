export type Family = "space" | "sky" | "water" | "meadow" | "flowers" | "animals" | "abstract" | "minimal";

export type BackgroundMeta = {
  slug: string;
  name: string;
  family: Family;
  /** path relative to src/components/backgrounds. Absent when there is no web code. */
  file?: string;
  description: string;
  /** what was taken out of the original, so the card is honest about it */
  strippedFrom: string;
  /**
   * "fill" scenes size themselves to their box. "contain" scenes are canvases with
   * a fixed ratio: they are letterboxed on `bg` instead of being cropped.
   */
  fit?: "fill" | "contain";
  /** Letterbox colour for "contain" scenes. */
  bg?: string;
  /** Files in public/ the code needs beside it. */
  assets?: string[];
  /** Shown on the site but not given out, because the code is not ours to license. */
  previewOnly?: boolean;
  /** Prompt and video only. It was rendered offline, so it has no web code. */
  videoOnly?: boolean;
};

export const SPONSOR_PRICE = 100;

export const FAMILY_LABEL: Record<Family, string> = {
  space: "Space",
  sky: "Sky",
  water: "Water",
  meadow: "Meadows",
  flowers: "Flowers",
  animals: "Animals",
  abstract: "Abstract",
  minimal: "Minimal",
};

/** The order of the gallery. BACKGROUNDS below keeps each family together, in this order. */
export const FAMILIES: Family[] = ["space", "sky", "water", "meadow", "flowers", "animals", "abstract", "minimal"];

export const BACKGROUNDS: BackgroundMeta[] = [
  {
    slug: "singularity",
    name: "Singularity",
    family: "space",
    file: "Singularity.tsx",
    bg: "#000000",
    description:
      "A black hole with its tilted disk of glowing gas, drawn by tracing how gravity bends each ray of light. The side turning toward you burns white, and the edges split into colour. Your cursor tilts the view.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "milky-way",
    name: "Milky Way",
    family: "space",
    file: "MilkyWay.tsx",
    bg: "#04030c",
    description:
      "The violet heart of the galaxy behind a river of dark dust, under thousands of twinkling stars. The gas rolls, light runs along the band and you drift slowly through the nearest stars. Your cursor shifts the depth and brightens the stars around it.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "orion-nebula",
    name: "Orion Nebula",
    family: "space",
    file: "OrionNebula.tsx",
    bg: "#07080d",
    description:
      "Young stars light a hollow of blue and magenta gas, ringed by a thin salmon shell, with rust-dark dust reaching across. Light pulses out through the rolling gas and near stars drift past. Your cursor shifts the depth and brightens the stars around it.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "event-horizon",
    name: "Event Horizon",
    family: "space",
    file: "EventHorizon.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "A circular black void ringed by hundreds of broken elliptical ink strokes, the inner filaments orbiting three times for every outer one.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "saturn",
    name: "Saturn",
    family: "space",
    file: "Saturn.tsx",
    description:
      "A ringed planet edge-on over a star field. Thousands of grains march along the rings; the cursor paints colour into them.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "orbital-ascent",
    name: "Orbital Ascent",
    family: "space",
    file: "OrbitalAscent.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "A craft climbing away from a sunlit planet, twin exhaust cones streaming behind it.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "orbital-drift",
    name: "Orbital Drift",
    family: "space",
    file: "OrbitalDrift.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "A wide ring of drifting ice with a lone figure standing at its edge.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "perihelion",
    name: "Perihelion",
    family: "space",
    file: "Perihelion.tsx",
    fit: "contain",
    bg: "#111114",
    description:
      "Luminous grains stream through a fixed curl of powder-blue nebula, gold flecks tracing its copper edge while distant stars twinkle in place.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "cinder",
    name: "Cinder",
    family: "space",
    file: "Cinder.tsx",
    fit: "contain",
    bg: "#0e0d0f",
    description:
      "Flecks of glowing dust circle an eclipsed planet on fixed elliptical tracks, under a steady champagne crescent.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "vesper",
    name: "Vesper",
    family: "space",
    file: "Vesper.tsx",
    fit: "contain",
    bg: "#020103",
    description:
      "Violet, vermilion and blue pigment curls into fine eddies beneath a molten orange planetary horizon.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "calypso",
    name: "Calypso",
    family: "space",
    file: "Calypso.tsx",
    fit: "contain",
    bg: "#010916",
    description:
      "Turquoise, salmon and cobalt cloud currents turn around anchored storm centres, with bright arcs running along the orange rings of a gas giant.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "lightfall",
    name: "Lightfall",
    family: "space",
    file: "Lightfall.tsx",
    fit: "contain",
    bg: "#080809",
    description:
      "A warm near-black star field behind a selective red and blue crescent, soft bands of peach, lilac, mint and cobalt bending into a fine point and sending light outward.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "space-spiral",
    name: "Space Spiral",
    family: "space",
    file: "SpaceSpiral.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "A tilted logarithmic spiral galaxy rising behind a low ridge.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "space-tidal",
    name: "Space Tidal",
    family: "space",
    file: "SpaceTidal.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "An asymmetric hairpin of star streams curling around a lone figure, in an ordered dither.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "space-lightfall",
    name: "Space Lightfall",
    family: "space",
    file: "SpaceLightfall.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "Cascades of blue light spilling over a ridge into a starlit valley.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "space-meadow",
    name: "Space Meadow",
    family: "space",
    file: "SpaceMeadow.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "A glowing meadow at the edge of a planet, clouds drifting along its limb and grass moving in the wind.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "nocturne",
    name: "Nocturne",
    family: "sky",
    file: "Nocturne.tsx",
    bg: "#000206",
    description:
      "Soft moonlit cumulus rising under a deep navy star field, billows rolling slowly while the sky holds still. Your cursor moves the moonlight.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "afterglow",
    name: "Afterglow",
    family: "sky",
    file: "Afterglow.tsx",
    bg: "#111550",
    description:
      "A coral and rose cloud tower on an indigo sky, a hidden golden light bleeding through apricot and pink into lavender. The light leans toward your cursor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "moonlit-cumulus",
    name: "Moonlit Cumulus",
    family: "sky",
    file: "MoonlitCumulus.tsx",
    fit: "contain",
    bg: "#070708",
    description:
      "Towering silver cumulus curling in over a black-and-white night sky, cloud lobes expanding and dissolving into neighbours under fine twinkling stars and one quiet meteor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "aurora",
    name: "Aurora",
    family: "sky",
    file: "Aurora.tsx",
    fit: "contain",
    bg: "#020812",
    description:
      "Blue aurora curtains over mountain peaks and 1,650 twinkling stars. The cursor pulls the light toward it; a tap sends a shockwave.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "spiral-pines",
    name: "Spiral Pines",
    family: "sky",
    file: "SpiralPines.tsx",
    fit: "contain",
    bg: "#02101a",
    description:
      "A swirling emerald and violet night sky through pine branches; tap for a shooting star.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "night-city",
    name: "Night City",
    family: "sky",
    file: "NightCity.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "A black-and-white skyline with shifting office lights, blinking spires and the odd shooting star.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "sunstitch",
    name: "Sunstitch",
    family: "sky",
    file: "Sunstitch.tsx",
    fit: "contain",
    bg: "#0a0b2a",
    description:
      "An embroidered landscape in tiny square stitches: a copper cumulus and a dark blue cloud drifting over a teal sky above a rippling meadow.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "sunlit-sea",
    name: "Sunlit Sea",
    family: "water",
    file: "SunlitSea.tsx",
    bg: "#27405f",
    description:
      "Open water rolling toward you under a low white sun, with a glittering path of light across the swell. The sun follows your cursor: move right and it sets, move left and it rises.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "opaline",
    name: "Opaline",
    family: "water",
    file: "Opaline.tsx",
    bg: "#263c69",
    description:
      "A rolling ocean of midnight blue liquid metal under a small white diffraction sun, thin-film rose and jade stretching across the slopes. Your cursor shifts the colours in the film.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "medusa",
    name: "Medusa",
    family: "water",
    file: "Medusa.tsx",
    bg: "#010208",
    description:
      "Glowing blue bodies with amber hearts drifting through black water, each ringed by an electric edge of specks it has pushed aside. Your cursor stirs the water.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "blue-swash",
    name: "Blue Swash",
    family: "water",
    file: "BlueSwash.tsx",
    fit: "contain",
    bg: "#01040a",
    description:
      "A night beach from above, its surf alive with glowing plankton. Each breaking wave and each rush of water up the sand flashes electric blue and fades to an afterglow. Drag your cursor through the water and it lights a sparkling trail.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "koi-pond",
    assets: ["/showcase/koi-wide.avif", "/showcase/koi-tall.avif"],
    name: "Koi Pond",
    family: "water",
    file: "KoiPondFill.tsx",
    description:
      "Five koi swimming in a sunlit forest pool below a small waterfall, through a 23-colour ordered dither.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "sunken-cave",
    name: "Sunken Cave",
    family: "water",
    file: "SunkenCave.tsx",
    description:
      "Light shafts, schools of fish and rising bubbles in a sunken reef cave.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "cloud-mirror",
    name: "Cloud Mirror",
    family: "water",
    file: "CloudMirror.tsx",
    fit: "contain",
    bg: "#080809",
    description:
      "A solitary tree on a low ochre bank below a towering cloud, its moving sky and branches reflected in dark water broken into irregular ripples.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "daisy-hollow",
    name: "Daisy Hollow",
    family: "meadow",
    file: "DaisyHollow.tsx",
    bg: "#7fa65a",
    description:
      "A soft green mound in a valley of daisies and pink wildflowers, under slow evening clouds. Wind rolls through the grass, and it parts around your cursor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "lilac-dusk",
    name: "Lilac Dusk",
    family: "meadow",
    file: "LilacDusk.tsx",
    bg: "#3f3a63",
    description:
      "A bent old tree in glowing violet blossom above a lavender field after sunset, petals drifting off on the wind. The lavender parts around your cursor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "grass-field",
    name: "Grass Field",
    family: "meadow",
    file: "GrassField.tsx",
    description:
      "Interactive grass on paper-and-noise ground. Run your cursor through it and the blades part.",
    strippedFrom: "heading, copy, button and giant 404 removed",
  },
  {
    slug: "grass-footer",
    name: "Grass Footer",
    family: "meadow",
    file: "GrassFooter.tsx",
    description: "The meadow that closes the portfolio, butterflies drifting over it.",
    strippedFrom: "links, copyright and tagline removed",
  },
  {
    slug: "cosmos-express",
    name: "Cosmos Express",
    family: "meadow",
    file: "CosmosExpress.tsx",
    description:
      "A green train rolls through a meadow of pink and white cosmos. Move across the flowers for a breeze.",
    strippedFrom: "day/night + sound controls removed",
  },
  {
    slug: "clover-sky",
    name: "Clover Sky",
    family: "meadow",
    file: "CloverSky.tsx",
    fit: "contain",
    bg: "#6f9bd3",
    description:
      "Sunlight through clover and pink and white flowers; leaves bend with the cursor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "moon-meadow",
    name: "Moon Meadow",
    family: "meadow",
    file: "MoonMeadow.tsx",
    fit: "contain",
    bg: "#050d38",
    description:
      "Moonlight over a voxel wildflower meadow and floating islands.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "dither-valley",
    assets: ["/images/footer/valley-land.avif", "/images/footer/valley-sky.avif"],
    name: "Dither Valley",
    family: "meadow",
    file: "DitherValley.tsx",
    description:
      "A painted valley cut to sixteen inks by a Bayer dither. The cursor sharpens it; a click turns day to dusk to night.",
    strippedFrom: "legal row, links, time button and wordmark removed",
  },
  {
    slug: "glow-petals",
    name: "Glow Petals",
    family: "flowers",
    file: "GlowPetals.tsx",
    bg: "#000204",
    description:
      "Dark translucent petals turning over in deep water, their rims lit teal and their skin scattered with glowing specks. The ones nearest your cursor roll away.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "silver-cosmos",
    name: "Silver Cosmos",
    family: "flowers",
    file: "SilverCosmos.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "One long-stemmed cosmos bloom bending in a faint breeze, drawn entirely as a fixed grid of silver italic digits.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "twin-poppies",
    name: "Twin Poppies",
    family: "flowers",
    file: "TwinPoppies.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "Two cupped poppies leaning on curved stems, the shorter one answering the same breeze a moment later.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "still-lotus",
    name: "Still Lotus",
    family: "flowers",
    file: "StillLotus.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "A lotus opening three tiers of pointed petals, its silver highlights mirrored in slow, expanding ripples.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "flat-meadow-cat",
    name: "Flat Meadow",
    family: "animals",
    file: "FlatMeadowCat.tsx",
    description:
      "Flat sky, sailing clouds, pointed trees and the cat sitting in the grass. Its eyes follow your cursor.",
    strippedFrom: "heading, copy, button, loading spinner and giant 404 removed",
  },
  {
    slug: "napping-meadow",
    name: "Napping Meadow",
    family: "animals",
    file: "NappingMeadow.tsx",
    description:
      "A painted canvas meadow with a sleeping cat in it. Throttled to 30fps, stops on hidden tabs.",
    strippedFrom: "404 mark, copy, button and audio controls removed",
  },
  {
    slug: "ascii-cat",
    name: "ASCII Cat",
    family: "animals",
    file: "AsciiCat.tsx",
    fit: "contain",
    bg: "#f1f2ef",
    description:
      "A round-headed cat drawn in horizontal ink dashes, blinking, swishing its tail and lifting one paw.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "ascii-bird",
    name: "ASCII Bird",
    family: "animals",
    file: "AsciiBird.tsx",
    fit: "contain",
    bg: "#ffffff",
    description:
      "A hummingbird hovering in place on blurred wings, printed as Braille dots on a fixed grid over white.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "cerulean",
    name: "Cerulean",
    family: "abstract",
    file: "Cerulean.tsx",
    bg: "#010307",
    description:
      "A bank of blue smoke turning over along the bottom, fraying upward into threads and loops against black, with bright specks glinting through it. Your cursor pushes the smoke.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "prism",
    name: "Prism",
    family: "abstract",
    file: "Prism.tsx",
    bg: "#131010",
    description:
      "A vertical long-exposure stream of light: ivory fibres and copper sparks packed into a narrow waist, fanning out through the top and bottom edges. The stream leans toward your cursor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "aurum",
    name: "Aurum",
    family: "abstract",
    file: "Aurum.tsx",
    bg: "#010101",
    description:
      "A molten gold thread winds in broadening bends between ochre ridges, thousands of warm glitter points carried downstream. They flare under your cursor.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "opal-silk",
    name: "Opal Silk",
    family: "abstract",
    file: "OpalSilk.tsx",
    fit: "contain",
    bg: "#161920",
    description:
      "Dark charcoal fabric with fine photographic grain, diffracted highlights running along narrow folds that breathe on their own. Drag to bend the weave, with a damped release.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "selvedge",
    name: "Selvedge",
    family: "abstract",
    file: "Selvedge.tsx",
    bg: "#03070f",
    description:
      "A full pane of fluted glass. Wide folds of blue, white and peach light drift behind its fixed vertical ribs, which bend and split them.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "lucent",
    name: "Lucent",
    family: "abstract",
    file: "Lucent.tsx",
    fit: "contain",
    bg: "#010206",
    description:
      "White, cyan and amber highlights slide across the inner surface of a fixed clear glass crest.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "duet",
    name: "Duet",
    family: "abstract",
    file: "Duet.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "Thin rainbow reflections run in opposite directions across two pieces of optical glass, divided by a still air gap.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "emberwave",
    name: "Emberwave",
    family: "abstract",
    file: "Emberwave.tsx",
    fit: "contain",
    bg: "#0b0e13",
    description:
      "A scarlet wave with an amber crest rolls across a wall of round, convex lights, burgundy folds dissolving behind it.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "pull-lamp",
    name: "Pull Lamp",
    family: "minimal",
    file: "PullLamp.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "A black pendant lamp on two fine wires in an empty dark frame. Drag the shade down and let go to switch the light; it rebounds on a damped spring.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "quarter-turn",
    name: "Quarter Turn",
    family: "minimal",
    file: "QuarterTurn.tsx",
    fit: "contain",
    bg: "#000000",
    description:
      "A 3x3x3 puzzle cube in a tilted three-quarter view, turning one whole layer at a time and settling into a crisp alignment.",
    strippedFrom: "nothing to remove — it carried no text",
  },
  {
    slug: "almost",
    name: "Almost",
    family: "minimal",
    file: "Almost.tsx",
    fit: "contain",
    bg: "#000",
    description:
      "Two hands made of tiny ASCII characters reach toward each other and stop just short of touching.",
    strippedFrom: "nothing to remove — it carried no text",
  },
];

/** A background free to download, or undefined if it's preview-only. */
export const downloadable = (slug: string) => BACKGROUNDS.find((b) => b.slug === slug && !b.previewOnly);
