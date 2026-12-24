import "server-only";
import type { BackgroundMeta } from "@/lib/registry";

/**
 * One prompt per background, written from how the scene is actually built.
 * Paste it into an AI coding tool to get a fresh take on the same animation.
 * Server only, and handed out by /api/prompt/<slug>.
 */
type Recipe = {
  /** What you see, from back to front. */
  look: string;
  /** What moves, and how. */
  motion: string;
  /** What the visitor can do. */
  input: string;
  /** How to build it. */
  build: string;
  palette: string;
};

const DITHER_ENGINE =
  "Canvas 2D on a 1600×900 artboard. Build a brightness buffer from thousands of soft points, then threshold it with a fixed 8×8 Bayer matrix. Keep the matrix locked to the canvas so pixels stay put while the scene moves under them. Render at the size of the box, up to 1440px wide, with image smoothing off.";
const SPARKS = "Moving the cursor draws a ring of sparks that expands and fades; a click sends out a larger one.";

const RECIPES: Record<string, Recipe> = {
  "lilac-dusk": {
    look: "Dusk over a lavender field. The sky runs from pink daylight low on the left to deep indigo at the upper right, above a hazy ridge of blue-violet mountains and low straw-coloured banks with a sliver of warm pond on the right. Just right of centre stands one bent old tree: a thick, twisted trunk that lies along the ground, rears up to the right and throws its crown back over to the left in a drooping crescent. Its blossom glows violet to near-white on the left and stays dark on one small right-hand limb. Weathered boulders sit half buried in the lavender, whose crest is lit by the tree while the foreground falls into shadow.",
    motion: "A seamless twelve-second loop. Gusts cross the lavender in waves, the crown sways as one while each leaf flutters, petals drift off to the right, and small motes of light pulse around the tree.",
    input: "The lavender parts around the pointer and springs back, and the view leans slightly for parallax.",
    build: "three.js with no models or image files. Compose on a flat sheet, then use an off-axis projection so the horizon sits low without tilting the camera. Draw the lavender as about 100,000 instanced cards with a flower-head atlas painted on a 2D canvas, cut out with alpha to coverage. Sweep tapering tubes along splines for the trunk and limbs, scatter twigs along the limbs and hang about 20 small folded leaves on each. Cut boulders from a sphere with random planes. Put sky, haze and mountains in one full-screen shader. Bend plants and tree in the vertex shader, using only whole multiples of the loop frequency. Fake the bloom with a few soft additive sprites rather than a post pass, and use an opaque canvas.",
    palette: "Sky #e6b0bb, #9c87b5, #665a90 and #3c3762; blossom #2b175c, #7042cc, #b080fa and #f0dbff; lavender #1b112d to #8c5cbd with #d9b8f7 tips; straw #cc8f75; bark #4d3340.",
  },
  nocturne: {
    look: "Moonlit cumulus under a clear field of stars. A bank of cloud fills the bottom left and steps down to a gap, a taller tower climbs the right side, and a darker bank sits low in front. The clouds are soft and full, with rounded billows on billows and wisps at the edges. Tops are pale ivory, the folds fall away to cool slate blue. More than half the frame is open sky.",
    motion: "The billows swell, roll and settle very slowly. Stars twinkle one by one. The view stays still, and the scene loops every twelve seconds.",
    input: "The cursor carries the moonlight from side to side, so the shading moves across the clouds.",
    build: "WebGL2 with no libraries. Gather cloud in about twenty soft ellipsoids, baked into a small 3D texture. Bake a second, tiling 3D texture of rounded cell noise and use it at three scales to carve billows. For each pixel, march through the volume and take five steps toward the moon to measure shadow. Drift the noise around a small circle so it loops. Trace a quarter of the pixels each frame and blend them into the previous picture, which keeps it smooth and fast.",
    palette: "Sky #000206 to #030514, ivory #f2e6d0, slate #4a5670, shadow #171c2b.",
  },
  afterglow: {
    look: "A tower of cloud on an indigo and plum sky, lit from inside by a light you never see. Colour runs outward from a golden hollow through apricot, coral and rose to lavender. Cooler banks of periwinkle and turquoise cloud lie across the bottom. The clouds are soft and deep, with real shadow in the folds and torn wisps at the edges.",
    motion: "The billows roll slowly and the hidden light wanders a little behind them, so the glow shifts from fold to fold. It loops every twelve seconds.",
    input: "The hidden light leans toward the cursor.",
    build: "WebGL2 with no libraries. Use the same volume method as any raymarched cloud: soft ellipsoids for the masses, tiling 3D cell noise for the billows, and a short march toward the light for shadow. Put a point light inside the hollow. Choose colour by distance from that light, darken it by the cloud in between, and add a warm glow close to the core. Give the front banks their own cool colours with rose edges. Spread a soft bloom round the bright parts.",
    palette: "Sky #0b0f45 and #3d1a61, gold #ffdb3d, apricot #ff8538, coral #ff5c4d, rose #f26694, lavender #8f70db, blue #213d9e, turquoise #0d7399.",
  },
  "milky-way": {
    look: "The heart of the Milky Way in violet. A band of glowing gas runs the length of the frame, pink-white and peach at its brightest, purple around that, and deep blue at the thin edges. A torn river of near-black dust winds down its middle, with a red tint where light leaks through. Thousands of small sharp stars cover everything, crowded along the band, with a handful of brighter blue, pink and amber ones.",
    motion: "The gas rolls and folds in plain sight, and soft waves of light travel up the band. The nearest stars drift outward past the viewer while distant ones hold still, stars twinkle one by one, and two shooting stars cross in each twelve-second loop.",
    input: "The cursor shifts the layers against each other for depth, and stars near it brighten.",
    build: "WebGL2 with no libraries. Bake one tiling texture with four sheets of gradient noise. In a first pass, add soft patches of colour along a curved band, warp them with the noise and roughen them at several scales. Lay dust over the top as a wandering line torn by the same noise, absorbing more green and blue than red. In a second pass, scatter stars in five grids of different cell size, dim them behind dust, and add a soft bloom. Drift each noise layer round a small circle so the loop closes. Stand the band upright on tall screens and slant it across wide ones.",
    palette: "Space #04030c, violet #7a35b0, blue #1f2f8c, pink #f0a8dc, peach #ff9e6b, dust #150509, stars white, #9fb8ff and #ffcc94.",
  },
  "orion-nebula": {
    look: "A stellar nursery. A cluster of white-hot young stars lights a hollow of magenta gas that cools to violet and blue. A thin salmon shell rings the hollow on its far side and is torn open on the near side. A tall wing of cloud rises above with a bright pink edge and blue haze boiling off it. Rust and brown dust fills one side, with dark tendrils crossing the bright heart. The other side is dark teal space with a few crisp stars, one of them orange with fine spikes.",
    motion: "The gas rolls in plain sight, and rings of light pulse outward from the cluster. The salmon shell shimmers, dust drifts across the heart, near stars slide outward past the viewer, and one shooting star crosses. It loops every twelve seconds.",
    input: "The cursor shifts the layers against each other for depth, and stars near it brighten.",
    build: "WebGL2 with no libraries. Bake one tiling texture with four sheets of gradient noise. Describe the hollow and the wing as distance fields and bend them with noise. Light each edge from its distance: a hard thin line, a soft glow inside, haze outside. Colour the gas by distance from the cluster. Comb streaks outward by sampling noise along the direction from the heart. Cover it with dust torn by noise at several scales, tinting what shows through toward rust. Add stars and bloom in a second pass, and loop the noise by moving it round small circles.",
    palette: "Space #07101a, magenta #e64ddb, violet #5c3dbd, blue #1a45a8, salmon #ff6b5c, rust #6b2b1a, brown #1d0f0d, orange star #ff6b38.",
  },
  "sunlit-sea": {
    look: "Open sea just above the water, with the horizon a little over halfway up. A small white sun hangs in the upper left of a steel-blue sky with thin haze. Dark blue swell rolls toward the viewer, covered in fine chop. A broken path of white glitter runs from the horizon down to the foreground beneath the sun.",
    motion: "Long swell and short chop move at the speeds real water gives them, and the glitter flickers with the slopes. It loops every twelve seconds.",
    input: "The sun follows the cursor, and the path of light follows the sun. Moving right makes it sink into the horizon and set: the sky and water turn gold, then a dim rose and indigo dusk. Moving left brings it back up.",
    build: "WebGL2 with no libraries. Add up 64 sharp-crested waves in two repeating patches, one 61 m wide for swell and one 7.3 m wide for chop. Take each wave's speed from its length, rounded so it fits the loop. Write height and slope to textures every frame. March each pixel's ray down to the surface, then shade it: sky reflected by angle, dark water below, a little green in thin crests, and a tight sun glint that widens with distance. Finish with bloom, the sun's glare and fine uneven rays.",
    palette: "Sky #2b4270 to #8a9ba3, water #05182b and #0d3a4a, sun #fffaf0, glitter #fff0d6.",
  },
  singularity: {
    look: "A black hole on pure black, its thin disk of glowing gas leaning from upper left to lower right. The far side of the disk is lifted over the hole into a tall arch, the near side passes in front as a straight bright edge, and one thin ring curves out beneath. Fine concentric streaks split into orange, violet, teal and blue at their edges. The side turning toward you burns white, the side turning away is dim and amber, and the tips of the disk fall out of focus.",
    motion: "The gas orbits without pause, much faster near the hole than at the rim, with a few brighter knots carried round in it. The view sways very slightly. Everything loops in twelve seconds.",
    input: "Moving the cursor gently tilts the view, and the bent light shifts with it.",
    build: "WebGL2 with no libraries. For each pixel, step a ray backwards from the eye with the Schwarzschild bending term, -1.5 h² p / r⁵, where the hole's radius is 1. Each time the ray crosses the disk plane between radius 2.05 and 13.2, add the gas there and let it partly hide what is behind. Take streaks from a texture baked once, long around the orbit and fine across it. Read red, green and blue at slightly different radii for the colour fringes. Turn the gas by radius to the power -1.5, crossfading two copies so the shear never winds up. Apply Doppler and gravitational shift to brightness and tint. Trace at up to 1600px wide, then add bloom, slight lens colour split, and blur at the far ends.",
    palette: "Black, white-hot core, amber #ffb255, orange, violet, teal and ice blue fringes.",
  },
  "daisy-hollow": {
    look: "A low view across a green valley. A smooth grassy mound sits in the middle, its left side in shade and its right edge glowing yellow-green. Hills rise on both sides, scattered with white daisies and pink, rose and lilac flowers. Large daisies fill the front corners, some sharp with drops of dew on the petals, some softly out of focus. Behind, cream and grey-lavender evening cumulus on a clear blue sky.",
    motion: "Gusts roll through the grass from the right, flower heads nod on their stems, clouds slowly billow, dew glints and a little pollen drifts. It loops every twelve seconds.",
    input: "Grass and flowers part around the cursor, and the view shifts slightly.",
    build: "Three.js. Shape the land with one height function. Scatter about 170,000 instanced blades with density falling as distance squared, so they cover the picture evenly, and bend them in the vertex shader. Bake sunlight and the mound's shadow into each blade. Build flowers as real geometry at three levels of detail: curved petals, a domed centre with floret bumps, and a stem. Paint clouds in a small texture from placed ovals and rounded noise, then light them from the right. Store blur in alpha and finish with a lens pass that softens only the closest flowers.",
    palette: "Grass #1a4509 to #87a833, sunlit #dbe85c, petals #fffef7, pink #f080c9, centres #f0bd1a, sky #66a3d9, cloud #fff2de and #8c9cb5.",
  },
  cerulean: {
    look: "A bank of blue smoke fills the bottom of a black frame, like ink in water shot close up. It is pale grey-blue on the left, cyan and cerulean toward the right, with soft billows, combed strands and shadowed folds. Its top edge frays upward into deep navy haze, then thin glowing threads, some closing into loops. Fine white-blue specks glint all through it, a few large and out of focus. The upper half stays almost black, leaving room for words.",
    motion: "Very slow. The billows turn over, threads bend and re-form, and specks drift and twinkle with the smoke. The whole scene loops every twelve seconds.",
    input: "Sweeping the cursor pushes the smoke and its specks aside. They settle back over a couple of seconds.",
    build: "WebGL2 with no libraries. Pass one, at up to 1200px wide in a half-float texture, works out thickness, threads, height and grain from warped gradient noise. Move every noise lookup around a circle once per loop, so it repeats exactly. Draw threads along a noise contour, divided by its slope to keep them thin. Pass two lights the height from the upper left, with nine short steps toward the light for shadow. Then draw about 120,000 additive points that read the smoke texture in the vertex shader, so they shine only where there is smoke. Finish with bloom from mipmaps, a soft tone curve and a little dither.",
    palette: "Ground #010307, navy #030e36, mid blue #0d549e, cyan #57c2f2, pale #b3ccee, specks #ebfaff.",
  },
  medusa: {
    look: "Black water with a faint navy murk. Five or six luminous bodies cross it, like jellyfish or slow comets: a blunt, feathered head in royal blue and pale lavender, an amber and wine-red heart, and a long smoky tail that breaks into curls. Around the front of each head, across a thin dark gap, runs a broken electric line in white and ice blue. Up close it is thousands of tiny specks pressed together, loosening into sparkling dust at the shoulders and streaming back along the wake.",
    motion: "Slow and weightless. Bodies drift in from off screen, pulse gently and leave again, their tails folding in the currents. The scene repeats every twelve seconds, because each body arrives where the one ahead of it stood.",
    input: "The cursor drags the water with it and clears a small space among the specks.",
    build: "WebGL2 with no libraries. Run a small fluid simulation at about 320×184: advect, drag the water along with each head, then remove divergence with 14 pressure steps. Carry glow, heat and fibre grain in a 1280×736 half-float texture moved by that flow, topped up inside each head and fading behind it. Keep about 260,000 specks in a 512×512 float texture. Each has a home it drifts back to, moves with the water, and is pushed out to a wobbling shell around the front of every head, open at the back. Never draw the bright line itself: it forms where specks pile up. Draw the specks as additive points that glow when disturbed, blur a reduced copy for bloom, and step the simulation at a fixed 60Hz. Put three bodies on each of three spline routes, evenly spaced, so the whole scene loops.",
    palette: "Ground #010208, navy #01020f, body #2b3bad to #9ea6ff, heart #eb8033 and #8c2b38, edge #80ccff to white.",
  },
  "blue-swash": {
    look: "A night beach seen from straight above. Black-blue sea fills the upper left, a pale cool-grey strip of sand runs diagonally across the lower right, and the waterline wanders slightly. Rows of waves roll in parallel to the shore. Where each one breaks, the surf glows electric blue, a granular froth of thousands of separate sparks, cyan at its brightest and nearly white where it is thickest. A thin bright rim of light marks the edge of each rush of water over the sand, and the wet sand beside it takes a faint blue reflection.",
    motion: "A wave arrives every four and a half seconds. Its crest flashes, the foam behind it churns inward and the glow is carried up the beach by the flow. The swash runs up the sand, lights its rim and slides back. Each spark flashes in about a fifth of a second and leaves a slower afterglow that fades over a second or two, so the surf is always flickering.",
    input: "The cursor drags the water with it. Where it moves, the plankton fire in a bright head with a long, sparkling trail that is bent by the flow, swirls into eddies and fades behind it. A faster pass lights more. Standing still lights nothing.",
    build: "WebGL2 with no libraries. Put the shore, waves and swash in one shared set of functions so the flow, the glow and the picture agree: a wandering waterline, crests that move in at a fixed period, and a swash timed to the arrival of each crest. Run a small fluid simulation at 320×180: advect, add a shove toward the sand at every breaking crest, drag the water along with the cursor, zero it on dry sand, then remove divergence with 14 pressure steps. Keep the glow in a 960×540 half-float texture with two channels, a flash that decays in 0.2 s and an afterglow that decays in 1.4 s. Move it along the flow by reading the nearest texel with a random sub-texel jitter, not by linear filtering, which would smear every spark into fog. Write new light only on single texels chosen by a per-texel hash: along the breaking crest and the foam behind it, along the rim of the swash, wherever the flow shears hard, and along the segment the cursor swept since the last step. Bloom a reduced copy at two sizes and add it back before a soft tone map.",
    palette: "Sea #010308 to #020a1b, sand #0f0e11 to #01030a when wet, spark #0547ff to #0fa6ff, hot core #80ebff to white.",
  },
  "glow-petals": {
    look: "A macro view into deep black water, filled edge to edge with long, wide petals like dark translucent membranes, each twisting as it crosses the frame. Their skin is nearly black with a faint blue sheen, their rims glow teal, and they are scattered with thousands of tiny ice-blue specks of mixed sizes. Three petals through the middle are sharp. Two at the sides sit close to the lens and several fall away behind, all softly out of focus.",
    motion: "A seamless twelve-second loop. Every petal rolls slowly around its own spine, out of step with the rest, while the spine drifts a little and the rim ruffles. The specks ride on the skin and twinkle gently.",
    input: "Petals near the pointer roll away from it and settle back, and the camera drifts slightly for parallax.",
    build: "three.js. Give each petal a five-point path with a width and a twist angle at every point, and spline them in the vertex shader over one shared grid; take the normal from finite differences so it follows the motion. Shade with a Fresnel rim, a thin bright hem, two soft blue highlights and two layers of cellular specks measured by arc length, never thinner than a pixel. Carry the petal ends out of the frame. Store signed defocus in the alpha of a half-float target, then gather about 64 spiral taps in a second pass, so near petals blur over sharp ones but far ones never bleed forward. Finish with a slight halo, a vignette and fine grain.",
    palette: "Ground #000204, skin #010205 to #020a13, blue #143d9e, teal #2b9ead, specks #85f0ff.",
  },
  "ascii-cat": {
    look: "One large cat standing side-on with its round face turned to us, right of centre on warm off-white paper. It is built only from short horizontal ink dashes on evenly spaced scanlines: thin dashes for the body, doubled ones for the darker tail tip and inner ears, solid blocks for the big eyes and the feet. A few flat lines under the paws are its shadow.",
    motion: "A six-second loop. The body breathes, the tail swishes in a slow S that lags toward the tip, the ears twitch, and the cat blinks twice quickly and once later. Once per loop it lifts a front paw and sets it down. The scanlines never move.",
    input: "None. It is a calm backdrop.",
    build: "Canvas 2D. Draw the cat from ellipses, tapered joints and paths into a hidden 960×540 greyscale mask. Sample the mask every 5px across and 6px down, average five neighbouring pixels, and turn brightness into a mark: skip the darkest, then a dot, a dash that thickens with brightness, a doubled dash, and a solid block. Drive every movement from whole multiples of one phase so the last frame meets the first.",
    palette: "Paper #f1f2ef and ink #101110. Nothing else.",
  },
  "ascii-bird": {
    look: "A hummingbird in profile hovering at the centre of a plain white page, long bill pointing right, wings raised and tail fanned below. It is printed entirely in small round dots grouped two by four like Braille, dense on the feathers and sparse on the pale belly, with a clear ring around the eye.",
    motion: "A six-second loop. The wings beat twelve times with the feathers trailing slightly behind one another, the far wing a little out of step. The body drifts in a small figure of eight and tilts with it, and the tail opens and closes. The dot grid stays fixed.",
    input: "None. It is a calm backdrop.",
    build: "Canvas 2D. Paint the bird in greyscale into a hidden 960×540 mask: fourteen layered feathers per wing, seven for the tail, then the body, bill and head. Sample it on a fixed 240×144 dot grid. Compare each sample with a seeded threshold that belongs to that dot, and let brightness set the dot's radius with a short soft ramp so dots fade instead of popping. Keep every frequency a whole multiple of the loop.",
    palette: "White #ffffff and near-black ink #111111. Nothing else.",
  },
  "cosmos-express": {
    look: "A summer sky with tall cumulus clouds. A long green passenger train with cream stripes crosses the middle of the frame on a raised track with overhead masts. The lower half is a dense meadow of pink and white cosmos, small and packed at the back, large and detailed in front.",
    motion: "The train rolls steadily and loops with no visible seam; every window, door and wheel stays locked to its carriage. Clouds shear slowly, faster at the crown than at the horizon. Flowers sway in layered gusts, each with its own phase.",
    input: "Moving across the flowers makes a local breeze that bends them away and springs back. A tap scatters petals. A tap on the train pauses it.",
    build: "Canvas 2D. Pre-render carriages and flower heads to offscreen sprites and draw them in depth order. Petals need rippled edges and radiating veins. Support a day and a night theme, and tween between them without rebuilding the scene.",
    palette: "Sky #77a4da to #b0cced, clouds #fffdf8, deep green carriages with cream trim, pink and white petals; night sky #0c1937.",
  },
  "napping-meadow": {
    look: "A sloping meadow at the edge of a wood, painted in broad, visible brush marks. A white and tabby cat sleeps on its back in the middle of the clearing, one paw in the air. Daisies and taller blades catch the light near the front.",
    motion: "The cat breathes slowly: the rib cage lifts and the painted fur patches follow it. The raised paw rolls on deeper breaths. The tail bends progressively from its base, curling late at the tip. Grass sways with its roots planted. A butterfly wanders through.",
    input: "Grass leans away from the cursor. Touching the cat gets a small, sleepy reaction.",
    build: "Canvas 2D capped at 30fps. Give the cat its own drawing space with jointed limbs and a tail made of fixed-length links. Cache hand-painted grass tufts and reuse them at several depths. Keep the paper grain fixed so it never flickers.",
    palette: "Greens #163e20, #355d31, #6eb467, #acd86a; cream fur #fff9e4; flower centres #edb82f.",
  },
  "flat-meadow-cat": {
    look: "A flat-illustration landscape: clear sky, rounded cumulus clouds with shaded undersides, a row of pointed trees and layered bands of meadow. A black cat sits in the grass with short tufts covering its paws.",
    motion: "Clouds sail slowly across. Grass tufts sway on springs. The cat blinks, and looks around by itself when nobody moves.",
    input: "The cat's head tilts and its eyes follow the cursor. Grass parts around the pointer. Each click changes the cat's mood: happy, surprised, in love, dizzy, sleepy, and grumpy if clicked too fast.",
    build: "SVG for the cat and scenery with framer-motion springs; canvas 2D for the grass. Build each cloud from a dome of overlapping circles. Size the cat from its container so it never outgrows the meadow.",
    palette: "Sky #8fbadb, clouds #fbf9f4 with #d5e3ea shade, meadow #9ba97b and #6a7c3f, cat #0b0b0b with yellow eyes #f2c94c.",
  },
  "grass-field": {
    look: "A deep, realistic meadow seen at a low angle, rising out of an off-white paper ground with a light noise texture. Wild tufts of uneven height, with a few sunflowers and sage sprigs.",
    motion: "Layered wind: slow gusts, smaller ripples travelling across the field, and a fine flutter on each blade.",
    input: "Blades part around the pointer, are swept along by fast movement, then spring back.",
    build: "three.js. Draw about 80,000 folded, tapered blades as one InstancedMesh, using far fewer in small boxes. Do wind and cursor bending in the vertex shader. Fog the far grass into the page colour so the field has no hard edge.",
    palette: "Paper #f7f6f3, grass #0b2310 at the roots to #5f8f3c and #9aa86a at the tips, flower centres #4a2c12.",
  },
  "grass-footer": {
    look: "A bright, fresh band of grass along the bottom of the section on a light ground, made to close a page. A few butterflies drift above it.",
    motion: "Grass moves in soft gusts. Butterflies follow loose, looping paths, flapping quickly and gliding between beats.",
    input: "Grass parts around the cursor and springs back.",
    build: "three.js instanced grass in a narrow depth band with a transparent background and no ground plane. Butterflies are small SVGs animated with framer-motion. Anchor everything to the bottom edge.",
    palette: "Fresh greens #2f5a2a, #3d6e32, #93ad86; butterflies #f3d36b, #9fd4c9, #e9e27a, #f2b37a.",
  },
  "dither-valley": {
    look: "A painted mountain valley in two layers, land in front of sky, reduced to exactly sixteen inks with an ordered dither, like a print from an old game.",
    motion: "Clouds and light drift slowly. Grass stirs at the foot of the frame and butterflies wander.",
    input: "Under the cursor the dither sharpens to single pixels, then coarsens again behind it; grass leans away and butterflies come over. A click sends out a ring that turns the hour: day, dusk, then night.",
    build: "A WebGL2 fragment shader over two images, with the land cut out by alpha. Map each pixel to the nearest of sixteen palette colours with an 8×8 Bayer threshold. Use one buffer pixel per CSS pixel and image-rendering: pixelated. Keep one palette per hour and cross the ring between them. Without WebGL2, stack the two images.",
    palette: "Day inks include #1f3640, #2f5f55, #7a7440, #a3b83f, #a9873c, #3f6aa8, #5a8bc8, #9a7fb8; shift the set warm for dusk and deep blue for night.",
  },
  saturn: {
    look: "A huge ringed planet seen almost edge-on against black, its rings sweeping in a tight arc from the left and out of frame. The rings are made of thousands of separate grains, with a dark inner face and dust glowing at the lip.",
    motion: "Grains march along their own lanes while the rings themselves stay still. Stars twinkle. Now and then a short, tapered shooting star crosses open sky only.",
    input: "The cursor paints rainbow colour into the grains it passes, which fades back to white. Stars warm up near it.",
    build: "Canvas 2D with additive blending. Define the lanes as nested curves, sample grains along the tangent, and space them wider in front for foreshortening. Listen for the pointer on the parent so links on top still work.",
    palette: "Monochrome white on #030303; cursor colours #ff606e, #ff9865, #ffe267, #aeff67, #58f5bf, #5cdffc, #6298ff.",
  },
  "night-city": {
    look: "A dense black-and-white skyline at night built only from lit windows: stepped towers, a tall spire, a chevron-patterned block and low buildings dissolving into scattered lights at street level.",
    motion: "Office lights switch on and off at random, a few at a time. Spire tips blink. A faint star or an occasional shooting star appears above.",
    input: "None. It is a calm backdrop.",
    build: "Canvas 2D at 736×650, scaled to its box with the ratio kept. Draw each building as a grid of window cells with its own pattern, projected on two faces to suggest depth. Cache the static parts and repaint only the cells that change.",
    palette: "Pure white on pure black, with grey only for distant windows.",
  },
  almost: {
    look: "Two hands made of tiny white text characters reach toward each other from opposite sides on black. The fingertips stop just short of touching.",
    motion: "The hands drift closer and back in a slow, breathing rhythm and never meet. Some characters shimmer.",
    input: "None. The gap is the point.",
    build: "Canvas 2D. Choose each glyph from a small ASCII set by the brightness of the hand at that point, denser characters for brighter areas. Draw the glyphs once into offscreen layers, then only move and blend four layers per frame.",
    palette: "White characters at varied opacity on #000000.",
  },
  "koi-pond": {
    look: "Looking down into a sunlit forest pool with five orange and white koi, a small waterfall at the top left, mossy rocks and ferns around the edge, all in a retro 23-colour dither.",
    motion: "Koi swim closed lanes at changing speeds. A wave travels down each body and builds toward a forked tail, while the head stays steady. Water shimmers and the waterfall runs.",
    input: "A tap on the water sends out a ripple. Taps on rocks and plants do nothing.",
    build: "Draw the fish, shadows and ripples with canvas 2D, then run the frame through a WebGL pass that snaps every pixel to the palette with an ordered Bayer dither. Build each koi from a spine where every vertebra trails the one before it. Expose pixelSize, dither strength and speed.",
    palette: "Greens #04140f, #0b4b3e, #14654f, #238a62, #5aa863, #a3c97a, #d8e6a0; koi in orange, white and a little red.",
  },
  aurora: {
    look: "Tall curtains of blue aurora over a dark mountain range, with about 1,650 stars behind.",
    motion: "Curtains fold and drift slowly, each ray with a soft lower edge and a long translucent tail. Stars twinkle at different rates.",
    input: "The cursor pulls the curtains toward it. A tap sends a shockwave through them.",
    build: "Canvas 2D at 1920×1080 with additive blending. Pre-render three ray sprites and stamp many of them along flowing curves. Draw the stars and peaks once into cached layers.",
    palette: "#010812, #020812, #071b38, #123356 for sky and peaks; pale cyan to electric blue for the light.",
  },
  "space-tidal": {
    look: "Streams of stars bend into one enormous, asymmetric hairpin around darkness. A lone figure stands tiny on a ridge at the bend.",
    motion: "Points flow along the streams, tight and fast at the inner lip and loose at the branching outer edge.",
    input: SPARKS,
    build: `${DITHER_ENGINE} Shape the hairpin with a compressed inner lip and outer streams that split.`,
    palette: "White points on pure black.",
  },
  "space-meadow": {
    look: "A huge blue and white planet rises on the right behind a dark green meadow with a soft pool of light on it. One tiny figure stands on the horizon against black space with a few coloured stars.",
    motion: "Clouds travel along the limb and wrap with no seam. Grass moves in the wind.",
    input: SPARKS,
    build: `${DITHER_ENGINE} Move the cloud field along the planet's curve, not straight across.`,
    palette: "Black space, ocean blue and white cloud with a blue rim of atmosphere, grass green fading to near-black.",
  },
  "space-spiral": {
    look: "A large tilted spiral of stars and dust sweeps up behind a dark, sloping ridge. One tiny figure stands on the ridge in front of the glow.",
    motion: "The arms turn slowly, with stars nearer the core moving faster.",
    input: SPARKS,
    build: `${DITHER_ENGINE} Place stars along logarithmic spiral arms, tilt the disk, and take the soft glow from dust density at two scales.`,
    palette: "Black, warm grey and soft cream at the core, with a few faint red and gold stars.",
  },
  "space-lightfall": {
    look: "Curved streams of blue light sweep down like rain onto a blinding white horizon. Below it lies a dark plain streaked with red, violet and amber. One tiny figure stands on the horizon.",
    motion: "Points stream down the curves and spread along the horizon. The bands below slide sideways at different speeds.",
    input: SPARKS,
    build: `${DITHER_ENGINE} Treat the streams as many curved particle lanes that meet and flatten at the horizon.`,
    palette: "Black, deep blue and pale blue above; white at the horizon; rust red, violet and amber below.",
  },
  "orbital-drift": {
    look: "A vast disk of blue ice and dust curves out of a brilliant white inner edge and fills the lower half of the frame, with black space above. One tiny figure walks on it.",
    motion: "Fragments drift in many lanes, each with its own radius, angle and speed; near ones pass faster.",
    input: SPARKS,
    build: `${DITHER_ENGINE} Give each lane its own radius, tangent and projected speed to sell the scale.`,
    palette: "Black, deep blue, steel blue, pale ice and white.",
  },
  "clover-sky": {
    look: "Lying in the grass, looking up: clover leaves and pink and white flowers lean in from the edges against a bright sky, with sunlight coming through the leaves.",
    motion: "Stems sway from beyond the frame and leaves turn gently on them, catching the light.",
    input: "Leaves bend with the cursor. A tap sends a ripple outward through them.",
    build: "Canvas 2D with painted leaf and flower sprites. Prepare blurred and shaded versions once for depth of field. Squash each leaf along two axes as it turns so it reads as a flat leaf in 3D.",
    palette: "Sky #6f9bd3, shaded leaf #203716, sunlit leaf #58662b to bright yellow-green, pink and white petals.",
  },
  "moon-meadow": {
    look: "A voxel meadow of wildflowers under a large moon, with small floating islands in a deep blue and violet sky.",
    motion: "Flowers sway in the wind, clouds glide and the islands bob.",
    input: "Flowers bend away from the cursor and settle with a soft spring.",
    build: "Canvas 2D drawing cuboids with a simple orbit projection, sorted by depth. Build each bloom from blocks and cache its wind poses. Use a critically damped spring so motion is the same at any refresh rate. Draw clouds and soft light once.",
    palette: "Night #020930, #050d38, #242073, violet #7744b9, pink #fc97da, moonlight #ebf6ff.",
  },
  "sunken-cave": {
    look: "Inside an underwater reef cave: light shafts fall from an opening above onto a sandy shelf, with coral and rock framing the dark edges.",
    motion: "Shafts sway and caustic light ripples on the sand. Schools of fish drift through, each fish slightly behind the one ahead with its own tail beat. Bubbles rise and wobble.",
    input: "None. It is a calm backdrop.",
    build: "Canvas 2D over a painted cave image. Compute caustics at low resolution and project them onto the shelf. Move each school along one path and give every fish a delay. Blend light additively.",
    palette: "#000e18, #011932, #093959 in the depths; #468ca3, #74c9db, #bdecfa in the light.",
  },
  "spiral-pines": {
    look: "A painted night sky of swirling emerald and violet vortices, framed by black pine branches.",
    motion: "The vortices turn slowly and pull the colour between them. Stars shimmer and branches barely move.",
    input: "Moving the cursor spins the vortices faster. A tap sends a shooting star.",
    build: "Canvas 2D. Advect a painted sky texture through a few vortex centres in small strips or tiles. Draw each pine crown once, with branches forking into finer sprays, and reuse it.",
    palette: "Near-black #010305 and #02101a, emerald and violet swirls, pale stars #dfffff and #ebffff.",
  },
};


/** The Spectrum scenes came with their own prompts; they are used almost as written. */
const SPECTRUM_SHARED = `Draw a text-free 16:9 WebGL 2 background. Lock the camera and the silhouette of every object. Use the opening frame as an immutable mask. Animate the material inside that mask in a seamless six-second cycle. Keep outlines, gaps, scale, orientation and framing unchanged even during interaction. Use the pointer to illuminate nearby details.`;
const SPECTRUM: Record<string, string> = {
  "perihelion": `Stream luminous grains through the fixed curl of a powder-blue nebula. Trace its copper edge with moving gold flecks while distant stars twinkle in place.`,
  "cinder": `Carry individual flecks of glowing dust around an eclipsed planet, following the existing elliptical tracks. Hold the champagne crescent and ring tilt steady.`,
  "calypso": `Circulate turquoise, salmon and cobalt cloud currents around anchored storm centers. Send bright arcs along the orange rings of the gas giant.`,
  "vesper": `Curl violet, vermilion and blue pigment into fine eddies beneath a stationary molten orange planetary horizon. Keep the negative space black.`,
  "duet": `Let thin rainbow reflections run in opposite directions across two pieces of optical glass. Keep the air gap and the curved edges unchanged.`,
  "lucent": `Animate the internal refraction of a fixed clear glass crest. Slide white, cyan and amber highlights across its inner surface.`,
};

/** These three also shipped with their own prompts; they are used almost as written. */
const MOTION_SHARED =
  "Use a locked 16:9 composition, no text, no camera rotation, no cursor glow and a 12-second loop.";
const MOTION: Record<string, string> = {
  "opal-silk": `Dark charcoal fabric, fine photographic grain, small warm white glints, saturated diffracted highlights along narrow folds. Let the folds breathe independently. Bend the weave locally under a drag, with a damped release.`,
  lightfall: `A warm near-black star field behind a selective red and blue crescent. Bend wide, soft bands of peach, lilac, mint and cobalt into a fine point. Send soft waves of light outward along their length.`,
  "cloud-mirror": `A solitary tree rooted on a low ochre bank below a towering white cloud. Let distant clouds travel behind smaller wisps. Leave the horizon steady. Reflect the moving tree and clouds in dark water with irregular horizontal wavelets.`,
};

/** These scenes shipped with their own prompts; they are used almost as written. */
const COLLECTION: Record<string, string> = {
  "orbital-ascent": `Draw a photographic view from low orbit in one WebGL 2 fragment shader, at the screen's own resolution. No images or 3D models. Lay it out on a 1600 × 900 artboard with a locked camera and a seamless twelve-second loop.

THE PLANET
Place a huge sphere off the lower right, so its edge sweeps up from the bottom left to the right side of the frame. Give the edge a hard, thin white line, then a blue atmosphere that thins into black space. Light it most strongly left of center and let both ends fall into shadow. Cover the ground with deep navy ocean and torn, wind-pulled clouds made from domain-warped noise. Measure the noise in ground distance, so the clouds flatten toward the horizon. Shade each cloud from the side facing the light. Fade out any octave finer than a pixel so nothing shimmers.

THE CRAFT
Just right of center, put one small matte black spaceplane pointing up and right, about 150 units long. Give it a needle nose that blends into swept wings, two tail fins, a canopy glint, fine panel lines, a cool rim light on the side facing the horizon and a warm glow around its two engines.

THE EXHAUST
Run two plumes from the engines to the lower left corner. Start each white-hot and narrow, with faint shock diamonds, then widen it through peach into torn coral smoke. Scroll noise that repeats along the plume, so the flow closes the loop exactly.

THE SKY
Three sizes of crisp stars, mostly white and ice blue with a few warm ones, twinkling at different speeds. Keep most of the upper left empty and dark for a headline. Add a trace of noise so the dark gradients never band.

MOTION
The craft sways a few units and tilts slightly, the exhaust streams fast, and the clouds barely change shape. Near the pointer, scatter small sparks that fade when it leaves.`,
  "selvedge": `Draw a full-bleed pane of fluted glass with a WebGL 2 fragment shader. No object, no outline and no empty margin: the glass covers the whole frame.

THE LIGHT BEHIND THE GLASS
Wide, soft folds sweep diagonally from the lower left to the upper right over near-black navy. Fill the folds with saturated electric blue. Run a glowing crest along each one that shifts between hot coral, peach and pure white. Leave large dark areas between them, so there is room for a headline.

THE GLASS
Cover the frame with straight vertical ribs, about 48 across a 16:9 frame, all the same width. Treat each rib as a small cylinder lens: offset the horizontal position you sample by the distance from the rib's center, so each rib squeezes a slice wider than itself and the folds break into stepped, repeating slivers. Sample red, green and blue at slightly different offsets for a faint color fringe. Darken the seams between ribs, and add a thin cool highlight down one side of each that brightens with the light behind it. Finish with a very fine grain.

MOTION
The ribs never move. Only the light drifts and folds behind them, slow and liquid, in a seamless six-second loop. Near the pointer the glass brightens gently and eases back when it leaves.`,
  "moonlit-cumulus": `Use a locked 16:9 camera, a 12-second loop and no text. Pointer motion steers the wind.

Black and white widescreen night sky, towering silver cumulus curling in from the right, small cloud banks along the bottom, fine twinkling stars, one quiet meteor. Keep the camera fixed. Let individual cloud lobes expand, overlap, shade one another and dissolve into neighboring forms. No text or hover glow.`,
  "pull-lamp": `Create a minimal, code-only, interactive 16:9 background. A single pendant hangs from the top center of a pure black frame. Give its matte black bell-shaped shade subtle graphite reflections, a thin silver elliptical lip and a recessed cool-white diffuser. Suspend it from two fine vertical wires and a loosely curved power lead. Leave the rest of the frame empty.

Start with the light off. Let a mouse or fingertip drag the shade down with progressively increasing resistance. Allow some lateral movement. On release, a short tug should settle without switching. Beyond the threshold, toggle the light and let the shade rebound on a damped spring. The wires stretch with the shade and the loose lead follows with slight inertia. Animate the illuminated diffuser and a soft, tapered falloff of white light that follows the angle of the shade, widening and disappearing into black before the bottom of the frame. No visible buttons, text, floor, particles or camera motion.`,
  "emberwave": `Build a 1920 × 1080 procedural animation in code. Use a fixed camera, 30 fps and an eight-second silent loop. Keep the physical grid perfectly still. Animate the color sampled at each cell. Use seeded variation so the texture stays stable. No image files, overlays, captions or watermarks.

Fill a near-black display with a 128 × 72 matrix of circular, subtly convex lights. Make the dark cells faintly visible. Send a thick wave of scarlet and deep vermilion across the panel from left to right. A narrow amber and pale gold crest rolls over a second red fold. Layer muted burgundy contours behind it and let them dissolve into charcoal. Move the main fold and secondary ripples at different speeds. Preserve deep black gaps and a sharp grid throughout.`,
  "sunstitch": `Build a 1920 × 1080 procedural animation in code. Use a fixed camera, 30 fps and an eight-second silent loop. Keep the physical grid perfectly still. Animate the color sampled at each cell. Use seeded variation so the texture stays stable. No image files, overlays, captions or watermarks.

Create an embroidered pixel-art landscape on a fine grid of 240 × 135 square stitches. Simulate diagonal thread fibers, tiny highlights and mild variations in yarn thickness. Build a towering copper-orange cumulus on the left with brilliant yellow sunlit edges and deep rust shadows. Balance it with a dark blue cloud outlined in pale turquoise on the right. Leave an opening of teal sky between them. Keep the cloud masses anchored as highlights travel over their lobes. Confine the narrow scarlet streaks to the distant horizon. Beneath a silhouetted tree line, ripple olive and lime threads across a narrow meadow.`,
  "blue-hour": `Build a 1920 × 1080 procedural animation in code. Use a fixed camera, 30 fps and an eight-second silent loop. Keep the physical grid perfectly still. Animate the color sampled at each cell. Use seeded variation so the texture stays stable. No image files, overlays, captions or watermarks.

Use a 128 × 72 array of closely spaced round dots separated by pure black. Fade the upper sky from almost invisible midnight into deep marine blue, then teal, blush, peach and a luminous yellow-orange horizon. Silhouette uneven hills and clustered tree crowns in the lower quarter. Slowly move a broad pool of golden light along the ridge, lowering it toward the trees while keeping the warm band visible. Let the blue deepen as the amber fades. Keep the contours quiet and the dot diameters constant.`,
  "quarter-turn": `Create a silent eight-second loop in code at 1920 × 1080 and 30 fps. Keep the background pure black. Use crisp white linework or monospaced glyphs, generous margins, a locked frame and no branding.

Float a 3 × 3 × 3 puzzle cube in a slightly tilted three-quarter view. Draw a thin white inset square on each exposed black tile with accurate perspective. Rotate one complete layer through 90 degrees with a gentle acceleration, a crisp alignment and a short pause. Alternate the front, top, right and opposing layers. Hide occluded faces. Leave a wide border of black around the cube.`,
  "event-horizon": `Create a silent eight-second loop in code at 1920 × 1080 and 30 fps. Keep the background pure black. Use crisp white linework or monospaced glyphs, generous margins, a locked frame and no branding.

Place a circular black void just above center, with a slender white arc along its upper limb. Incline the orbital plane by 22 degrees. Surround the void with hundreds of broken elliptical ink strokes and pinpricks of white dust. Carry the far arcs behind the disk and sweep the near arcs across its lower edge. Tightly packed inner filaments complete three orbits while outer strokes complete one.`,
  "silver-cosmos": `Use a still 16:9 camera, black ground and silver italic decimal digits. Keep the number grid fixed and animate the shading from actual procedural flower geometry. Use an eight-second seamless loop, no titles, no scenery and no particles.

Center one long, thin stem. Shape nine overlapping, slightly scalloped petals around a dark seed head. Let a faint breeze bend the stem from its fixed base. Tilt the bloom and move highlights along the folds with a small delay between petals.`,
  "twin-poppies": `Use a still 16:9 camera, black ground and silver italic decimal digits. Keep the number grid fixed and animate the shading from actual procedural flower geometry. Use an eight-second seamless loop, no titles, no scenery and no particles.

Place two cupped poppies at different heights on gently curved stems. Leave open space between them. Let them lean with the same breeze, the shorter one responding a moment later. Light only the petal rims and a few fine creases.`,
  "still-lotus": `Use a still 16:9 camera, black ground and silver italic decimal digits. Keep the number grid fixed and animate the shading from actual procedural flower geometry. Use an eight-second seamless loop, no titles, no scenery and no particles.

Float one lotus just below center. Open three tiers of pointed petals a little at a time. Mirror their silver highlights in a few expanding elliptical ripples fading into black.`,
  "prism": `Build a silent 8-second 16:9 background in pure procedural code at 1600 × 900, 30 fps. Lock the camera. Animate the physical elements in the scene. Loop all phases over 240 distinct frames with no hold or fade at the seam. Use only geometry, computed lighting, seeded particles and mathematical noise. No image assets, video textures, titles, logos, borders or UI.

A vertical long-exposure stream of light in a nearly black field. Shape a narrow S at the center, with a wide fan opening out through the top and bottom edges. Pack the waist with warm ivory optical fibers, copper-orange sparks, occasional ice blue, mint and violet streaks. Send tapered bursts upward at two speeds along independent curved paths. Let hairline threads cross behind soft luminous cores. Scatter tiny suspended gold dust grains around the flow, increasingly sparse toward the dark sides. Preserve delicate highlight gradients.`,
  "opaline": `Build a silent 8-second 16:9 background in pure procedural code at 1600 × 900, 30 fps. Lock the camera. Animate the physical elements in the scene. Loop all phases over 240 distinct frames with no hold or fade at the seam. Use only geometry, computed lighting, seeded particles and mathematical noise. No image assets, video textures, titles, logos, borders or UI.

Set the lens just above a rolling ocean of midnight blue liquid metal. Place the horizon at 42 percent of frame height and a small white diffraction sun in the upper left third against a clear steel-blue sky. Use crossing travelling waves and perspective projection. Reflect the sky in fine silver lines at the crests and stretch thin-film colors across the slopes in soft pools of rose, amber, jade and indigo. Let each pool elongate, fold and disappear with the local surface normal. Small pinpricks of sunlight flare briefly along the reflection path.`,
  "aurum": `Build a silent 8-second 16:9 background in pure procedural code at 1600 × 900, 30 fps. Lock the camera. Animate the physical elements in the scene. Loop all phases over 240 distinct frames with no hold or fade at the seam. Use only geometry, computed lighting, seeded particles and mathematical noise. No image assets, video textures, titles, logos, borders or UI.

Open on a silent valley under a perfectly black sky. A fine molten-gold thread appears between distant ochre ridges and winds in broadening S bends into the foreground. Give the sand subtle horizontal erosion and a deep shadow on the right. Let a turquoise current emerge along the right edge of the near bend. Carry thousands of warm glitter points downstream, fading each in and out independently as it turns in the light. Keep the brightest glow in the middle distance. A soft amber spill traces the banks.`,
};

/** Closes every prompt that shipped with the scene, so each one stands alone. */
const finish = (meta: BackgroundMeta) => `The finished scene: ${meta.description}

Deliver it as a React + TypeScript component that pauses off screen and on hidden tabs, and holds a still frame when the visitor prefers reduced motion. ${meta.fit === "contain" ? `Size it to its parent and letterbox it on ${meta.bg ?? "#000"} rather than cropping.` : "Cover the parent at any size, from a phone to an ultra-wide monitor, without stretching."} Base motion on elapsed time, run it outside React state, cap the pixel ratio at 2, and clean up every listener, observer and animation frame on unmount. No text, buttons or logos in the scene.`;

export function buildPrompt(meta: BackgroundMeta): string | null {
  if (SPECTRUM[meta.slug]) {
    return `${SPECTRUM_SHARED}\n\n${meta.name} — ${SPECTRUM[meta.slug]}\n\n${finish(meta)}\n`;
  }
  if (MOTION[meta.slug]) {
    return `${MOTION_SHARED}\n\n${meta.name}\n${MOTION[meta.slug]}\n\n${finish(meta)}\n`;
  }
  if (COLLECTION[meta.slug]) {
    const close = meta.videoOnly
      ? "This one was rendered offline rather than in a browser, so any language that can write frames will do."
      : finish(meta);
    return `${COLLECTION[meta.slug]}\n\n${close}\n`;
  }
  const r = RECIPES[meta.slug];
  if (!r) return null;
  const name = meta.name.replace(/[^A-Za-z]/g, "");
  return `Build an animated website background called "${meta.name}" as one self-contained React + TypeScript component named ${name}.

WHAT IT LOOKS LIKE
${r.look}

MOTION
${r.motion}

INTERACTION
${r.input}

COLOURS
${r.palette}

HOW TO BUILD IT
${r.build}

REQUIREMENTS
- Fill the parent box and stay sharp on high-density screens, with the pixel ratio capped at 2.
- ${meta.fit === "contain" ? `Keep the scene's own aspect ratio and letterbox it on ${meta.bg ?? "#000"}; never crop it.` : "Cover the box at any size, from a phone to an ultra-wide monitor, without stretching."}
- Run the animation outside React state. Do not re-render the component each frame.
- Base motion on elapsed time, so it runs at the same speed at 60Hz and 120Hz.
- Pause when the component is off screen or the tab is hidden.
- Show a finished still frame when the visitor prefers reduced motion.
- Remove every listener, observer and animation frame on unmount.
- Leave room for text on top: no headings, buttons or logos inside the scene.
- Include "use client" and a short usage example. Do not fetch anything from other sites.

Before you finish, check that the first frame is already complete, that the loop has no visible jump, and that the scene still reads clearly at 400px wide.
`;
}
