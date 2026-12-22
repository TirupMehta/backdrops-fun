// Loads the main pages of a production build in Chrome with a cold cache and
// prints the median of several runs. "mobile" imitates a mid-range phone on
// slow 4G (1.6 Mbps, 150 ms, 4x slower CPU), as Lighthouse does.
// usage: npm run build && npm start -- --port 3078
//        node scripts/bench.mjs [--save file.json] [--against file.json]
//        ORIGIN=http://localhost:3078 RUNS=3 PAGES=/,/sunlit-sea
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const ORIGIN = process.env.ORIGIN ?? "http://localhost:3078", RUNS = Number(process.env.RUNS ?? 3);
const PAGES = (process.env.PAGES ?? "/,/backgrounds/3d,/sunlit-sea,/grass-field").split(",");
const PROFILES = {
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, cpu: 4, kbps: 1600, rtt: 150, watch: 7000 },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, cpu: 1, kbps: 10000, rtt: 40, watch: 3500 },
};
const flag = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

async function load(browser, { cpu, kbps, rtt, watch, ...device }, path) {
  const context = await browser.newContext(device), page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: rtt, downloadThroughput: (kbps * 1000) / 8, uploadThroughput: (kbps * 500) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  const kind = new Map(), bytes = { js: 0, image: 0, video: 0, other: 0 };
  cdp.on("Network.responseReceived", (e) => kind.set(e.requestId, e.type === "Script" ? "js" : e.response.mimeType.startsWith("video") ? "video" : e.response.mimeType.startsWith("image") ? "image" : "other"));
  cdp.on("Network.dataReceived", (e) => { bytes[kind.get(e.requestId) ?? "other"] += e.encodedDataLength; });
  await page.addInitScript(() => {
    const seen = (window.__seen = { lcp: 0, cls: 0, tbt: 0 });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { seen.lcp = e.startTime; })).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) seen.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { seen.tbt += Math.max(0, e.duration - 50); })).observe({ type: "longtask", buffered: true });
  });
  await page.goto(ORIGIN + path, { waitUntil: "commit" });
  await page.waitForTimeout(watch);
  const seen = await page.evaluate(() => ({ ...window.__seen, fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0 }));
  await context.close();
  const kb = Object.fromEntries(Object.entries(bytes).map(([k, v]) => [`${k}KB`, v / 1024]));
  return { fcp: seen.fcp, lcp: seen.lcp, tbt: seen.tbt, cls: seen.cls * 1000, ...kb, totalKB: Object.values(kb).reduce((a, b) => a + b, 0) };
}

const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const before = flag("--against") ? JSON.parse(readFileSync(flag("--against"), "utf8")) : {}, results = {};
for (const [name, profile] of Object.entries(PROFILES)) {
  for (const path of PAGES) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await load(browser, profile, path));
    const key = `${name} ${path}`;
    results[key] = Object.fromEntries(Object.keys(runs[0]).map((k) => [k, Math.round(median(runs.map((r) => r[k])))]));
    console.log(key.padEnd(26), Object.entries(results[key]).map(([k, v]) => `${k} ${before[key] ? `${before[key][k]}→` : ""}${v}`).join("  "));
  }
}
await browser.close();
if (flag("--save")) writeFileSync(flag("--save"), JSON.stringify(results, null, 2));
