// Renders the Dot Scenes straight from their engine: the gallery preview
// (public/previews) and the 1080p download (content/videos). Frame-exact, no
// browser needed. Needs ffmpeg.  usage: node scripts/render-dot-videos.ts
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createLoom, HEIGHT, WIDTH } from "../src/components/backgrounds/scenes/DotLoom.ts";

const SCENES = [["emberwave", 0], ["sunstitch", 1], ["blue-hour", 2]] as const;
const FPS = 30, FRAMES = 8 * FPS;

function encode(scene: 0 | 1 | 2, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
      "-s", `${WIDTH}x${HEIGHT}`, "-r", String(FPS), "-i", "-", ...args], { stdio: ["pipe", "inherit", "inherit"] });
    ff.on("error", reject);
    ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    const draw = createLoom(scene);
    let f = 0;
    const pump = () => {
      while (f < FRAMES) if (!ff.stdin.write(Buffer.from(draw(f++ / FRAMES)))) return void ff.stdin.once("drain", pump);
      ff.stdin.end();
    };
    pump();
  });
}

mkdirSync("content/videos", { recursive: true });
await Promise.all(SCENES.map(async ([slug, scene]) => {
  const x264 = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an"];
  await encode(scene, [...x264, "-crf", "18", "-preset", "medium", `content/videos/${slug}.mp4`]);
  await encode(scene, ["-vf", "scale=960:540:flags=lanczos", ...x264, "-crf", "26", "-preset", "slow", `public/previews/${slug}.mp4`]);
  await new Promise<void>((resolve, reject) => {
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-i", `public/previews/${slug}.mp4`, "-frames:v", "1", "-q:v", "4", `public/previews/${slug}.jpg`], { stdio: "inherit" });
    ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });
  console.log("done", slug);
}));
