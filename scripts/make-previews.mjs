// Cuts the 960x540 gallery clips and their posters from content/videos/,
// so a preview always shows exactly what the download contains. Each clip is
// made twice: AV1, less than half the size, and H.264 for browsers without it.
// usage: node scripts/make-previews.mjs [slug ...]
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);
const all = [...readFileSync("src/lib/registry.ts", "utf8").matchAll(/slug:\s*"([^"]+)"/g)].map((m) => m[1]);
const queue = process.argv.slice(2).length ? process.argv.slice(2) : all;
/** Seconds into the clip for the poster, where the first frame says too little. */
const POSTER = { "pull-lamp": 3 };
/** Busy scenes, all grass, petals and ripples, need a stronger setting to come out small in AV1. */
const CRF = Object.fromEntries(["event-horizon", "koi-pond", "grass-field", "grass-footer", "daisy-hollow", "sunlit-sea", "milky-way", "cosmos-express"].map((slug) => [slug, "60"]));

await Promise.all(Array.from({ length: 4 }, async () => {
  for (let slug; (slug = queue.shift()); ) {
    const out = `public/previews/${slug}`;
    await run("ffmpeg", ["-y", "-loglevel", "error", "-i", `content/videos/${slug}.mp4`, "-an", "-vf", "scale=960:540:flags=lanczos",
      "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "28", "-maxrate", "1200k", "-bufsize", "2400k", "-preset", "slow", "-movflags", "+faststart", `${out}.mp4`]);
    await run("ffmpeg", ["-y", "-loglevel", "error", "-i", `content/videos/${slug}.mp4`, "-an", "-vf", "scale=960:540:flags=lanczos",
      "-c:v", "libsvtav1", "-preset", "4", "-crf", CRF[slug] ?? "54", "-pix_fmt", "yuv420p10le", "-g", "300", "-movflags", "+faststart", `${out}.av1.mp4`]);
    await run("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(POSTER[slug] ?? 0), "-i", `content/videos/${slug}.mp4`,
      "-vf", "scale=960:540:flags=lanczos", "-frames:v", "1", "-q:v", "3", `${out}.jpg`]);
    console.log("done", slug);
  }
}));
