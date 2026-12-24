import { BACKGROUNDS, type BackgroundMeta } from "@/lib/registry";
import type { Faq } from "@/lib/seo";

/* What each scene is really drawn with, checked against its source. Keep this true:
   the topic pages, the detail pages and llms.txt all repeat it. */
const THREE = ["grass-field", "grass-footer", "lilac-dusk", "glow-petals", "daisy-hollow"];
const WEBGL = [
  "opal-silk", "selvedge", "perihelion", "cinder", "calypso", "vesper", "duet", "lucent",
  "orbital-ascent", "koi-pond", "dither-valley", "medusa", "blue-swash", "cerulean", "singularity",
  "nocturne", "afterglow", "sunlit-sea", "milky-way", "orion-nebula", "opaline", "prism", "aurum",
];
const MOTION = ["grass-footer", "flat-meadow-cat"];

export function engineOf(b: BackgroundMeta): string {
  if (b.videoOnly) return "Video";
  if (THREE.includes(b.slug)) return "Three.js";
  if (WEBGL.includes(b.slug)) return "WebGL";
  if (b.slug === "flat-meadow-cat") return "SVG and Canvas";
  return "Canvas 2D";
}

/** npm packages the copied code imports, besides React. */
export const packagesOf = (b: BackgroundMeta) => [
  ...(THREE.includes(b.slug) ? ["three"] : []),
  ...(MOTION.includes(b.slug) ? ["framer-motion"] : []),
];

export type Topic = {
  slug: string;
  /** Link text, and the page's subject in a few words. */
  name: string;
  /** The <title> and the <h1>. */
  title: string;
  description: string;
  /** Opens with a sentence that answers the search on its own. */
  intro: string[];
  pick: (b: BackgroundMeta) => boolean;
  faqs: Faq[];
};

const any = (...slugs: string[]) => (b: BackgroundMeta) => slugs.includes(b.slug);

export const TOPICS: Topic[] = [
  {
    slug: "3d",
    name: "3D backgrounds",
    title: "Free 3D Backgrounds for Websites",
    description: "Free animated 3D backgrounds for websites: planets, grass, black holes, glass and a puzzle cube. Copy the React code or download the video.",
    intro: [
      "These are free 3D backgrounds you can put behind a hero, a footer or a whole page. Each one is a moving scene with depth: a planet seen from orbit, a field of grass that parts under the cursor, a cube that turns one layer at a time.",
      "Most don't need a 3D engine. The perspective and lighting are computed in a shader or on a 2D canvas, so there are no models to download. The grass scenes, Daisy Hollow, Lilac Dusk and Glow Petals use Three.js, because thousands of separate blades and leaves call for it.",
    ],
    pick: any(
      "daisy-hollow", "singularity", "glow-petals", "lilac-dusk", "grass-field", "grass-footer", "quarter-turn", "saturn", "pull-lamp", "opal-silk", "event-horizon",
      "orbital-ascent", "orbital-drift", "calypso", "vesper", "cinder", "lucent", "duet", "moon-meadow", "opaline",
    ),
    faqs: [
      ["Do I need Three.js to use a 3D background?", "No. Only Grass Field, Grass Footer, Daisy Hollow, Lilac Dusk and Glow Petals import Three.js. The other coded scenes here draw their depth with WebGL shaders or Canvas 2D and need no 3D library."],
      ["Will a 3D background slow my page down?", "Each scene pauses when it is off screen or the tab is hidden. For a page where every kilobyte counts, use the MP4 version instead of the code."],
    ],
  },
  {
    slug: "three-js",
    name: "Three.js and WebGL backgrounds",
    title: "Free Three.js & WebGL Backgrounds",
    description: "Free Three.js and WebGL backgrounds for React: a glowing tree, interactive grass, fluted glass, silk and planets. Copy the full TypeScript source.",
    intro: [
      "Here are the backgrounds that run on the GPU: five built with Three.js, and the rest written straight in WebGL with no library. All come with the full React and TypeScript source.",
      "Grass Field, Grass Footer, Daisy Hollow, Lilac Dusk and Glow Petals are the Three.js ones. The first four draw thousands of instanced plants that bend away from the pointer; Glow Petals twists its petals in a shader and blurs them through a lens. The WebGL scenes put a fragment shader on one canvas, which keeps the bundle small and makes them good to read if you are learning shaders.",
    ],
    pick: (b) => THREE.includes(b.slug) || WEBGL.includes(b.slug),
    faqs: [
      ["Which of these use Three.js?", "Grass Field, Grass Footer, Daisy Hollow, Lilac Dusk and Glow Petals. Install it with npm install three. The others on this page use the browser's WebGL API directly."],
      ["Do they work with React Three Fiber?", "They don't need it. Each one is a plain React component that owns its canvas, so it can sit beside a React Three Fiber scene without sharing anything."],
      ["Can I use them in Next.js?", "Yes. Every component starts with \"use client\". Load it with next/dynamic to keep it out of the first bundle."],
    ],
  },
  {
    slug: "generative-art",
    name: "Generative and Three.js art",
    title: "Generative Art Backgrounds in Code",
    description: "Free generative art for the web: ASCII hands, ink strokes, digit flowers, dithered galaxies and Three.js grass, with source code and AI prompts.",
    intro: [
      "Generative art is artwork drawn by a program instead of by hand. These pieces are drawn live by code: flowers made of italic digits, a black hole traced ray by ray, a meadow embroidered in square stitches.",
      "Every piece comes with its source and with a prompt that describes how it is built. Read the code, change the numbers, or paste the prompt into an AI coding tool and ask for your own version.",
    ],
    pick: (b) => !b.videoOnly && any(
      "pull-lamp", "quarter-turn", "event-horizon", "silver-cosmos", "twin-poppies", "still-lotus", "ascii-bird", "ascii-cat", "almost", "sunstitch", "emberwave",
      "singularity", "medusa", "blue-swash", "cerulean", "lilac-dusk", "glow-petals", "grass-field", "saturn", "space-spiral", "opal-silk", "perihelion",
    )(b),
    faqs: [
      ["Is this Three.js art?", "Some of it. Lilac Dusk, Glow Petals and Grass Field are Three.js. Opal Silk and Perihelion are WebGL shaders, and the rest are drawn with Canvas 2D."],
      ["Can I use the prompts with any AI tool?", "Yes. They are plain text that spells out the look, the motion, the colours and the build, so they work in any AI coding assistant."],
    ],
  },
  {
    slug: "react",
    name: "React backgrounds",
    title: "Free Animated Backgrounds for React & Next.js",
    description: "Copy-paste animated background components for React and Next.js, in TypeScript. Free under the MIT licence, and most need no extra packages.",
    intro: [
      "Each of these is an animated background packaged as a React component in TypeScript. Copy the code, keep the file paths it lists, and place the component inside a positioned container.",
      "They work in Next.js, Vite or any other React setup. Animation runs outside React state, so your page does not re-render on every frame. Most import nothing but React.",
    ],
    pick: (b) => !b.videoOnly,
    faqs: [
      ["How do I add an animated background in React?", "Copy the component, wrap your section in a container with position: relative and overflow: hidden, render the background first, then put your content above it in its own positioned element."],
      ["Which npm packages do I need?", "Usually none. Grass Field, Daisy Hollow, Lilac Dusk and Glow Petals need three, Flat Meadow needs framer-motion, and Grass Footer needs both."],
      ["Do they respect reduced motion?", "Yes. When a visitor has asked their system for less motion, the scene holds a still frame."],
    ],
  },
  {
    slug: "wallpapers",
    name: "3D wallpapers",
    title: "Free 3D & Animated Wallpapers",
    description: "Free animated 3D wallpapers as MP4 loops: space, clouds, liquid metal, night skies and glass. Download without an account.",
    intro: [
      "These scenes work as moving wallpaper as well as they do on a web page. Each one downloads as a widescreen MP4 with no logo, text or account in the way.",
      "To use one on a desktop, open the file in a live wallpaper app such as Wallpaper Engine or Lively on Windows, or Plash on a Mac. The videos also suit a second screen, an event display or a wall projection.",
    ],
    pick: any(
      "milky-way", "orion-nebula", "sunlit-sea", "singularity", "daisy-hollow", "cerulean", "medusa", "glow-petals", "lilac-dusk", "aurum", "opaline", "prism", "nocturne", "afterglow", "lightfall", "moonlit-cumulus", "cloud-mirror", "calypso", "vesper", "cinder",
      "perihelion", "aurora", "saturn", "orbital-drift", "moon-meadow", "night-city", "cosmos-express", "sunken-cave", "koi-pond",
    ),
    faqs: [
      ["What size are the animated wallpapers?", "They are all 1920 × 1080 MP4 files, 16:9."],
      ["Are the wallpapers free?", "Yes. There is no payment, sign-up or watermark."],
      ["Can I use one as a phone wallpaper?", "They are widescreen, so a phone will crop the sides. Scenes with one centred subject, such as Singularity, crop best."],
    ],
  },
  {
    slug: "video",
    name: "Video backgrounds",
    title: "Free Video Backgrounds for Websites",
    description: "Free looping MP4 video backgrounds for website heroes, landing pages and slides. No watermark and no account.",
    intro: [
      "Every background in the library downloads as a silent MP4. Use one where you can't run code: a Webflow, Framer, WordPress or Shopify hero, a slide deck, or a video edit.",
      "Every one is also available as live code, for when you would rather run the scene itself.",
    ],
    pick: () => true,
    faqs: [
      ["How do I use an MP4 as a website background?", "Add a video element with the autoplay, muted, loop and playsinline attributes, set it to object-fit: cover behind your content, and give it a poster image. Browsers only autoplay video that is muted."],
      ["Should I use the video or the code?", "Use the code when you want the scene to react to the cursor and stay sharp at any size. Use the video when your site builder can't run a React component."],
    ],
  },
  {
    slug: "space",
    name: "Space backgrounds",
    title: "Free Animated Space Backgrounds",
    description: "Free animated space backgrounds: the Milky Way, the Orion Nebula, black holes, Saturn, star fields and planets. Code, prompt and video for each.",
    intro: [
      "These are animated space backgrounds: black holes with bent light, a spiral galaxy, Saturn's rings, drifting ice and glowing planetary horizons. Dark edges leave room for a headline.",
      "Several are drawn in black-and-white ordered dither, the pattern early computer screens used to fake shades of grey. The others are full-colour shaders.",
    ],
    pick: (b) => b.family === "space",
    faqs: [
      ["Which one is the black hole background?", "There are two. Singularity traces light through curved space, so its glowing disk bends over the hole the way physics says it should. Event Horizon draws one in ink strokes."],
      ["Do any react to the cursor?", "Yes. In Saturn, for example, the cursor paints colour into the rings."],
    ],
  },
  {
    slug: "night-sky",
    name: "Night sky backgrounds",
    title: "Free Animated Night Sky & Aurora Backgrounds",
    description: "Free animated night sky backgrounds with stars, aurora, moonlit clouds and a city skyline. Copy the code or download the video.",
    intro: [
      "These backgrounds are set after dark: aurora over mountain peaks, moonlit cloud, a skyline with office lights switching on and off, and a swirling sky behind pine branches.",
      "They suit dark-mode sites, where a bright background would fight the interface.",
    ],
    pick: any("milky-way", "nocturne", "aurora", "moonlit-cumulus", "spiral-pines", "night-city", "saturn", "lilac-dusk", "moon-meadow", "lightfall"),
    faqs: [["Is there an aurora background?", "Yes. Aurora has blue curtains of light over mountains with 1,650 twinkling stars. The cursor pulls the light toward it and a tap sends out a shockwave."]],
  },
  {
    slug: "nature",
    name: "Nature backgrounds",
    title: "Free Animated Nature & Grass Backgrounds",
    description: "Free animated nature backgrounds: interactive grass, meadows, flowers, koi, clouds and a reef cave. Code, prompt and video for each.",
    intro: [
      "These are animated nature scenes: grass you can run the cursor through, a train passing a flower meadow, koi under a small waterfall, open sea in the sun, and fish in a sunken cave.",
      "Many respond to the visitor. Blades part, leaves bend, and in Flat Meadow the cat's eyes follow the pointer.",
    ],
    pick: (b) => ["meadow", "flowers"].includes(b.family) || any("sunlit-sea", "koi-pond", "sunken-cave", "cloud-mirror", "sunstitch", "napping-meadow", "flat-meadow-cat")(b),
    faqs: [["Which one is the interactive grass background?", "Grass Field. It is built with Three.js, and the blades part around the cursor. Grass Footer uses the same meadow as a page footer, with butterflies, and Daisy Hollow adds hills full of flowers."]],
  },
  {
    slug: "water",
    name: "Water backgrounds",
    title: "Free Animated Water & Ocean Backgrounds",
    description: "Free animated water backgrounds for websites: rolling open sea, liquid metal waves, jellyfish, koi and a reef cave. Code, prompt and video for each.",
    intro: [
      "These are animated water backgrounds: open sea under a low sun, an ocean of liquid metal, glowing jellyfish-like bodies in black water, koi in a forest pool, and a reef cave full of fish.",
      "In Sunlit Sea the sun follows the cursor, so moving to the right makes it set. In Medusa the cursor stirs the water itself.",
    ],
    pick: any("sunlit-sea", "opaline", "medusa", "blue-swash", "koi-pond", "sunken-cave", "cloud-mirror", "glow-petals", "still-lotus"),
    faqs: [
      ["Which one looks most like a real ocean?", "Sunlit Sea. Its waves move at the speeds real water gives them, with a path of sunlight glittering across the swell. Opaline has the same rolling water made of midnight blue liquid metal."],
      ["Do the water backgrounds loop?", "Yes. Each one also downloads as an MP4 that repeats without a visible jump."],
    ],
  },
  {
    slug: "clouds",
    name: "Cloud and sky backgrounds",
    title: "Free Animated Cloud & Sky Backgrounds",
    description: "Free animated cloud and sky backgrounds: moonlit cumulus, a glowing sunset tower, reflected clouds and a stitched sky. Code, prompt and video.",
    intro: [
      "These backgrounds are built around clouds: moonlit cumulus under a field of stars, a coral cloud tower lit from inside, a black-and-white cloudscape, and a towering cloud mirrored in dark water.",
      "Nocturne and Afterglow are real volumes, not flat pictures. Each point is shaded by how much cloud lies between it and the light, and the cursor moves that light around.",
    ],
    pick: any("nocturne", "afterglow", "moonlit-cumulus", "cloud-mirror", "sunstitch", "daisy-hollow", "cerulean"),
    faqs: [
      ["Which cloud background suits a dark website?", "Nocturne, which is soft moonlit cloud on a deep navy sky, or Moonlit Cumulus, which is entirely black and white."],
      ["Is there one for a sunset?", "Afterglow has a coral and rose cloud tower on an indigo sky. For a sunset over water, use Sunlit Sea and move the cursor to the right."],
    ],
  },
  {
    slug: "flowers",
    name: "Flower backgrounds",
    title: "Free Animated Flower Backgrounds",
    description: "Free animated flower backgrounds: daisy hills, a violet tree in blossom, glowing petals, poppies and a lotus. Code, prompt and video for each.",
    intro: [
      "These are animated flower backgrounds: a hill of daisies and pink wildflowers, a blossoming tree above lavender, dark petals rolling through deep water, and a train crossing a field of cosmos.",
      "Silver Cosmos, Twin Poppies and Still Lotus take another route. Each flower is drawn as a fixed grid of tiny silver characters on black, and it still bends in the breeze.",
    ],
    pick: (b) => b.family === "flowers" || any("daisy-hollow", "lilac-dusk", "cosmos-express", "clover-sky", "moon-meadow")(b),
    faqs: [
      ["Do the flowers react to the cursor?", "Some do. The grass in Daisy Hollow and the lavender in Lilac Dusk part around it, the leaves in Clover Sky bend with it, and the nearest petals in Glow Petals roll away."],
      ["Which one works as a page background?", "Glow Petals is the simplest behind text, because it is dark and even from edge to edge."],
    ],
  },
  {
    slug: "dither",
    name: "Dither and ASCII backgrounds",
    title: "Free Dither & ASCII Backgrounds",
    description: "Free animated dither and ASCII art backgrounds for websites: Bayer-dithered space, valleys and koi, plus ASCII cats, birds and hands.",
    intro: [
      "Dithering uses a fixed pattern of dots to suggest more shades than are really there. ASCII art does the same with characters. These backgrounds bring both retro looks to a moving scene.",
      "The dither pattern stays locked to the screen while the scene moves beneath it, which stops the image from shimmering.",
    ],
    pick: any(
      "dither-valley", "koi-pond", "ascii-bird", "ascii-cat", "almost", "sunstitch", "emberwave", "silver-cosmos", "twin-poppies", "still-lotus",
      "space-tidal", "space-meadow", "space-spiral", "space-lightfall", "orbital-drift",
    ),
    faqs: [["What is a Bayer dither?", "It is an ordered dither that compares each pixel's brightness with a small repeating grid of thresholds. The result is the regular crosshatch texture seen in early computer graphics."]],
  },
  {
    slug: "abstract",
    name: "Abstract backgrounds",
    title: "Free Abstract Animated Backgrounds",
    description: "Free abstract animated backgrounds: liquid metal, glass, silk, light trails and gold glitter for hero sections and landing pages.",
    intro: [
      "These abstract backgrounds are light, glass, fabric and liquid metal in slow motion. With no clear subject, they add movement without pulling attention from your copy.",
      "Selvedge, Glow Petals, Medusa, Cerulean, Prism, Opaline and Aurum fill any box edge to edge, which makes them the simplest choices for a wide hero.",
    ],
    pick: any("cerulean", "medusa", "glow-petals", "selvedge", "opal-silk", "duet", "lucent", "prism", "opaline", "aurum", "lightfall", "emberwave", "perihelion", "vesper", "event-horizon"),
    faqs: [["Which background works best behind text?", "Pick one with a large quiet area and place your text there. A half-transparent dark layer between the scene and the text keeps the contrast steady while the background moves."]],
  },
];

export const topicItems = (t: Topic) => BACKGROUNDS.filter(t.pick);
/** The topics a background appears in, leaving out the two that hold nearly everything. */
export const topicsOf = (b: BackgroundMeta) => TOPICS.filter((t) => !["react", "video"].includes(t.slug) && t.pick(b));
