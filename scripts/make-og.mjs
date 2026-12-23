// Draws public/og.jpg, the picture shown when someone shares a link to the site:
// the home page's chrome title on its grid, over three real scenes.
// usage: node scripts/make-og.mjs [slug slug slug]
// After changing it, raise the ?v= number in src/lib/seo.tsx so apps fetch the new one.
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { chromium } from "playwright-core";

const slugs = process.argv.length > 2 ? process.argv.slice(2, 5) : ["calypso", "afterglow", "koi-pond"];
const data = (path, type) => `data:${type};base64,${readFileSync(path).toString("base64")}`;
const source = stripTypeScriptTypes(readFileSync("src/components/ui/ChromeText.tsx", "utf8").replace(/^[\s\S]*?(?=function paintChrome)/, "").replace(/function animateChrome[\s\S]*$/, ""));

const html = `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;position:relative;color:#f1f2f4;font-family:"Instrument Sans";
  background:linear-gradient(90deg,#ffffff14 1px,transparent 1px) -1px 0/100px 100px,linear-gradient(#ffffff14 1px,transparent 1px) 0 -1px/100px 100px,#151618}
.word{position:absolute;z-index:1;left:99px;top:49px;width:1002px;height:252px;padding:2px 14px;background:#151618;border:1px solid #ffffff4d;display:grid;place-items:center}
canvas{width:970px;height:238px;display:block}
i{position:absolute;width:17px;height:17px;background:linear-gradient(#fff,#fff) 8px 0/1px 17px no-repeat,linear-gradient(#fff,#fff) 0 8px/17px 1px no-repeat}
p{position:absolute;left:99px;top:300px;width:1002px;height:100px;display:grid;place-items:center;background:#151618;border:1px solid #ffffff26;border-top:0;font-size:41px;letter-spacing:-.025em}
.row{position:absolute;left:24px;right:24px;top:424px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.row img{width:100%;height:240px;object-fit:cover;border-radius:26px;display:block;outline:1px solid #ffffff1f;outline-offset:-1px}
</style>
<div class="word"><canvas></canvas><i style="left:-9px;top:-9px"></i><i style="right:-9px;top:-9px"></i><i style="left:-9px;bottom:-9px"></i><i style="right:-9px;bottom:-9px"></i></div>
<p>Free 3D and animated backgrounds for websites</p>
<div class="row">${slugs.map((s) => `<img src="${data(`public/previews/${s}.jpg`, "image/jpeg")}">`).join("")}</div>
<script>${source}
paintChrome(document.querySelector("canvas"),"Backdrops")(2.1,.5,.5,0,10)</script>`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
if (!(await page.evaluate(() => document.fonts.check('41px "Instrument Sans"')))) throw new Error("The site's font did not load.");
await page.screenshot({ path: "public/og.jpg", type: "jpeg", quality: 88 });
await browser.close();
