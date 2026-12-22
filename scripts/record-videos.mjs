// Records the 1080p downloads into content/videos/, one frame at a time.
// The page runs on a clock this script steps by 1/30s, so no frame is ever
// dropped or repeated however slow a scene is to draw. Clips of scenes that
// never repeat are cut where the picture best matches the start, then
// dissolved over the seam, so every file loops cleanly. Where a dissolve would
// show a double image, the scene gets a true loop instead (see the lists below).
// Needs the dev server running, Chrome and ffmpeg.
// usage: node scripts/record-videos.mjs [slug ...]
import { chromium } from "playwright-core";
import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);
const BASE = process.env.BASE ?? "http://localhost:3077";
const reg = readFileSync("src/lib/registry.ts", "utf8");
// Video-only scenes were rendered offline; there is no page to record.
const all = [...reg.matchAll(/slug:\s*"([^"]+)"([\s\S]*?)\n  \}/g)].filter((m) => !m[2].includes("videoOnly: true")).map((m) => m[1]);
const queue = process.argv.slice(2).length ? process.argv.slice(2) : all;
const name = (f) => `${String(f).padStart(5, "0")}.jpg`;
const FPS = 30, WARM = 5000, WORKERS = Number(process.env.WORKERS ?? 3);
const FADE = 24, SHORTEST = 200, LONGEST = 280;
/** Scenes with a loop of their own, in frames. They need no dissolve. */
const PERIOD = { opaline: 240, prism: 240, aurum: 240, "lilac-dusk": 360, "glow-petals": 360, selvedge: 180, "orbital-ascent": 360, "ascii-cat": 180, "ascii-bird": 180, "opal-silk": 360, lightfall: 360, "moonlit-cumulus": 360, "cloud-mirror": 360 };
/** Scenes whose main subject repeats exactly after this many frames; only the small stuff dissolves. */
const CUT = { "milky-way": 360, "orion-nebula": 360, nocturne: 360, afterglow: 360, "sunlit-sea": 360, singularity: 360, "daisy-hollow": 360, cerulean: 360, medusa: 360, "cosmos-express": 254, "koi-pond": 471 };
/** Gentle sways, played forward then back with an eased turn: seconds of scene in each direction. */
const SWAY = { "clover-sky": 3.4, "flat-meadow-cat": 4 };
/** Where a dissolve would show, look further for a better match. */
const SEARCH = { "napping-meadow": 420 };
/** Scenes that need a hand on them, given the page and the frame number. */
const ACT = { "pull-lamp": pullLamp };
mkdirSync("content/videos", { recursive: true });

/** A full koi route takes 75s. For a short loop each fish swims the smoothest closed run of five points on its own route. */
function koiTour(routes) {
  return routes.map((p) => {
    let best, low = Infinity;
    for (let s = 0; s < p.length; s++) {
      const q = Array.from({ length: 5 }, (_, k) => p[(s + k) % p.length]);
      let cost = 0;
      for (let k = 0; k < 5; k++) {
        const [a, b, c] = [q[k], q[(k + 1) % 5], q[(k + 2) % 5]];
        const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]);
        const size = Math.hypot(b[0] - a[0], b[1] - a[1]);
        cost += Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) ** 2 + Math.abs(Math.log(size / 120)) * 2;
      }
      if (cost < low) { low = cost; best = q; }
    }
    return best;
  });
}

/** Edits a scene's code on its way to the browser. */
const patchCode = (page, edit) => page.route("**/*.js*", async (route) => {
  const res = await route.fetch();
  await route.fulfill({ response: res, body: edit(await res.text()) });
});

async function pullLamp(page, f) {
  for (const [start, dir] of [[14, 1], [152, -1]]) {
    const t = (f - start) / 24;
    if (f === start) { await page.mouse.move(960, 245); await page.mouse.down(); }
    if (t > 0 && t <= 1) await page.mouse.move(960 + dir * 51 * Math.sin(t * 1.8), 245 + 213 * t * t * (3 - 2 * t));
    if (f === start + 25) { await page.mouse.up(); await page.mouse.move(200, 900); }
  }
}

/** Replaces the page's clocks. They run normally until __freeze(), then only move on __step(ms). */
function clock() {
  addEventListener("DOMContentLoaded", () => {
    document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "nextjs-portal{display:none!important}" }));
  });
  const now = performance.now.bind(performance), date = Date.now.bind(Date);
  const raf = requestAnimationFrame.bind(window), caf = cancelAnimationFrame.bind(window);
  const st = setTimeout.bind(window), ct = clearTimeout.bind(window);
  let frozen = false, t = 0, epoch = 0, next = 1e6;
  const frames = new Map(), timers = new Map();
  performance.now = () => (frozen ? t : now());
  Date.now = () => (frozen ? Math.round(epoch + t) : date());
  window.requestAnimationFrame = (fn) => {
    const id = next++;
    frames.set(id, { fn, real: frozen ? 0 : raf((ts) => { if (!frozen && frames.delete(id)) fn(ts); }) });
    return id;
  };
  window.cancelAnimationFrame = (id) => { caf(frames.get(id)?.real); frames.delete(id); };
  const later = (every) => (fn, ms = 0, ...args) => {
    const id = next++, gap = Math.max(+ms || 0, every ? 1 : 0);
    const timer = { due: performance.now() + gap, gap, every, call: () => typeof fn === "function" && fn(...args) };
    const arm = () => { timer.real = st(() => {
      if (frozen || !timers.has(id)) return;
      if (every) { timer.due = now() + gap; arm(); } else timers.delete(id);
      timer.call();
    }, Math.max(0, timer.due - now())); };
    timers.set(id, timer);
    if (!frozen) arm();
    return id;
  };
  window.setTimeout = later(false);
  window.setInterval = later(true);
  window.clearTimeout = window.clearInterval = (id) => { ct(timers.get(id)?.real); timers.delete(id); };
  window.__freeze = () => { t = now(); epoch = date() - t; frozen = true; for (const a of document.getAnimations()) a.pause(); };
  window.__step = async (ms) => {
    t += ms;
    for (const a of document.getAnimations()) {
      if (a.playState === "running") a.pause();
      if (a.playState !== "paused") continue;
      const at = (a.currentTime ?? 0) + ms * a.playbackRate, end = a.effect?.getComputedTiming().endTime ?? Infinity;
      if (at >= end) a.finish(); else a.currentTime = at;
    }
    for (const [id, timer] of [...timers].filter(([, x]) => x.due <= t).sort((a, b) => a[1].due - b[1].due)) {
      if (!timers.has(id)) continue;
      if (timer.every) timer.due += Math.max(timer.gap, 1); else timers.delete(id);
      timer.call();
    }
    const batch = [...frames.values()];
    frames.clear();
    for (const { fn } of batch) fn(t);
    await new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });
  };
}

/** Frame count whose next frame looks most like the first few. */
async function bestCut(dir, longest) {
  const w = 96, h = 54, size = w * h;
  const { stdout } = await run("ffmpeg", ["-loglevel", "error", "-i", `${dir}/%05d.jpg`, "-vf", `scale=${w}:${h},format=gray`, "-f", "rawvideo", "-"], { encoding: "buffer", maxBuffer: 1 << 28 });
  let best = SHORTEST, low = Infinity;
  for (let n = SHORTEST; n <= longest; n++) {
    let sum = 0;
    for (let k = 0; k < FADE; k += 4) for (let i = 0; i < size; i++) sum += (stdout[(n + k) * size + i] - stdout[k * size + i]) ** 2;
    if (sum < low) { low = sum; best = n; }
  }
  return best;
}

async function record(slug) {
  const began = Date.now(), dir = `.rec/hd-${slug}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(clock);
    if (slug === "moonlit-cumulus") {
      // It draws at 960px in a worker to stay light on the page. Draw it here in step, at full size.
      await page.addInitScript(() => { delete window.Worker; });
      await patchCode(page, (code) => code.replace(/resolution: 960/g, "resolution: 1920"));
    }
    if (slug === "koi-pond") {
      await page.addInitScript(`window.__tour = ${koiTour}`);
      await patchCode(page, (code) => {
        const at = code.indexOf("const routes = [");
        if (at < 0) return code;
        const open = at + "const routes = ".length;
        let end = open, depth = 0;
        do { depth += code[end] === "[" ? 1 : code[end] === "]" ? -1 : 0; end++; } while (depth);
        return `${code.slice(0, open)}window.__tour(${code.slice(open, end)})${code.slice(end)}`;
      });
    }
    await page.goto(`${BASE}/${slug}/raw`, { waitUntil: "load" });
    await page.waitForTimeout(WARM);
    const cdp = await page.context().newCDPSession(page);
    await page.evaluate(() => window.__freeze());
    const period = PERIOD[slug] ?? (ACT[slug] ? 240 : 0);
    const sway = SWAY[slug], half = 120, longest = SEARCH[slug] ?? LONGEST;
    const total = sway ? half + 1 : CUT[slug] ? CUT[slug] + FADE : period ? period + (ACT[slug] ? FADE : 0) : longest + FADE;
    const eased = (f) => (sway * 1000 * (1 - Math.cos((Math.PI * f) / half))) / 2;
    for (let f = 0; f < total; f++) {
      await ACT[slug]?.(page, f);
      await page.evaluate((ms) => window.__step(ms), sway ? (f ? eased(f) - eased(f - 1) : 0) : 1000 / FPS);
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 96, optimizeForSpeed: true });
      writeFileSync(`${dir}/${name(f)}`, Buffer.from(data, "base64"));
    }
    // Forward 0..half, then back again, without showing either end twice.
    if (sway) for (let f = 1; f < half; f++) copyFileSync(`${dir}/${name(half - f)}`, `${dir}/${name(half + f)}`);
    const n = sway ? half * 2 : CUT[slug] ?? (period || (await bestCut(dir, longest)));
    const seam = PERIOD[slug] || sway ? "[0:v]null[v]"
      : `[0:v]split=3[a][b][c];[a]trim=start_frame=0:end_frame=${FADE},setpts=PTS-STARTPTS[in];` +
        `[b]trim=start_frame=${n}:end_frame=${n + FADE},setpts=PTS-STARTPTS[out];` +
        `[out][in]blend=all_expr='A+(B-A)*(N+1)/${FADE + 1}'[mix];` +
        `[c]trim=start_frame=${FADE}:end_frame=${n},setpts=PTS-STARTPTS[rest];[mix][rest]concat=n=2:v=1[v]`;
    await run("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%05d.jpg`,
      "-filter_complex", `${seam};[v]scale=1920:1080:out_color_matrix=bt709:out_range=tv,format=yuv420p[o]`, "-map", "[o]",
      "-c:v", "libx264", "-crf", "18", "-maxrate", "30M", "-bufsize", "60M", "-preset", "medium",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", `content/videos/${slug}.mp4`]);
    console.log("done", slug, `${n} frames, ${((Date.now() - began) / 1000).toFixed(0)}s`, errors.length ? `PAGE ERRORS: ${errors[0]}` : "");
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
}

await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let slug; (slug = queue.shift()); ) await record(slug).catch((e) => console.log("FAILED", slug, e.message));
}));
