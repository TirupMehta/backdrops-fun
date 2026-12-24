# backdrops

Animated and 3D backgrounds for websites, given away free: the React code, an
AI prompt and a video of each one.

**[See them all at backdrops.fun](https://backdrops.fun)**: [3D](https://backdrops.fun/backgrounds/3d),
[Three.js and WebGL](https://backdrops.fun/backgrounds/three-js),
[React](https://backdrops.fun/backgrounds/react) and
[video](https://backdrops.fun/backgrounds/video) backgrounds.

The first few came from Palak Sharma's own live pages, with the headings, copy
and buttons taken out so only the scene was left. The rest were made for this
library.

Copy a background and drop it into a container:

```tsx
<section className="relative isolate overflow-hidden">
  <CosmosExpress />
  <div className="relative">…your content…</div>
</section>
```

## The library

Fifty-seven backgrounds, each with code, a video, a preview clip and a prompt. The full list is
`src/lib/registry.ts`. These came from live pages and had something removed:

| Background | From | Taken out |
| --- | --- | --- |
| Cosmos Express | portfolio hero | day/night + sound controls |
| Napping Meadow | "taking a nap" 404 | 404 mark, copy, button, audio controls |
| Flat Meadow | "still loading cat" 404 | loading spinner, heading, copy, button, giant 404 |
| Grass Field | "touch some grass" 404 | heading, copy, button, giant 404 |
| Grass Footer | portfolio footer | links, copyright, tagline |
| Dither Valley | RewampUI footer | legal row, links, time button, wordmark |

## What Copy gives you

The whole thing. Most backgrounds are a thin wrapper over an engine in
`scenes/`, so copying the wrapper alone would hand you a broken import. The
Copy button walks the local imports and gives you every file, each under its
own path banner. Keep the paths and the relative imports resolve.

Source is served from `/api/source/<slug>` rather than embedded in the page —
`CosmosExpress` alone is 115 KB, since it carries its sky texture inline, and
nobody should download that to look at a grid. It is fetched when someone
reaches for the button, so the click does not wait on the network.

## Dependencies

Most backgrounds need nothing. The ones that do:

- `three` — Grass Field, Grass Footer, Lilac Dusk, Glow Petals, Daisy Hollow
- `framer-motion` — Grass Footer's butterflies, Flat Meadow
- Dither Valley needs `public/images/footer/valley-{land,sky}.avif`

## House rules

- **Respects `prefers-reduced-motion`.** Animation stops; a still frame remains.
- **Only runs on screen.** Every canvas mounts within a screen of the viewport
  and stops when it leaves, or when the tab is hidden.
- **Themed by props**, not by editing the file.

## Development

Needs Node 20.9 or newer.

```bash
npm install
npm run dev
```

It runs with no environment variables at all. Settings are listed in
`.env.example`; real values belong in `.env.local`, which git ignores.

| Folder | What is in it |
| --- | --- |
| `src/components/backgrounds` | One component per background |
| `src/components/backgrounds/scenes` | The engines behind them |
| `src/components/ui` | The site itself |
| `src/app` | Pages and API routes |
| `src/lib` | The library's list, topics, rate limits and storage |
| `src/content` | The prompts |
| `scripts` | Recording, previews, uploads and the speed benchmark |
| `public/previews` | Gallery stills and clips |

`node scripts/bench.mjs` measures page speed on a throttled phone and a desktop,
against a production build. How to run it is at the top of the file.

## Licence

MIT. See [LICENSE](LICENSE). A few scenes marked `previewOnly` in
`src/lib/registry.ts` aren't covered — their code was ported from other
projects under terms that don't allow redistribution.

## Access

Everything is free, with no account and no licence key. The prompt, code and
video for each background are served straight from `/api/prompt/<slug>`,
`/api/source/<slug>` and `/api/video/<slug>`.

Each API route is rate limited per visitor (`LIMITS` in `src/lib/rate-limit.ts`)
and answers `429` with `Retry-After` beyond that. Counts are kept per server
instance; set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to share
them across all of them.

1. Copy `.env.example` to `.env.local`.
2. The 1080p downloads live in a private R2 bucket as `<slug>.mp4`. Set
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET`,
   both locally and on the server. Leave all four empty to serve them from
   `content/videos/` (not committed) instead. The gallery clips are in
   `public/previews/` and ship with the site, so the CDN serves them.
   To add or change a background, with the dev server running:

   ```bash
   node scripts/record-videos.mjs <slug>
   node scripts/make-previews.mjs <slug>
   node --env-file=.env.local scripts/upload-videos.mjs
   ```

   The upload skips what R2 already has, checks every file afterwards, and fails
   if one is missing. `--check` only checks.
3. Mark anything you can't license with `previewOnly` in `src/lib/registry.ts`.

## Search

Titles, share tags and structured data come from `src/lib/seo.tsx`. The topic
pages at `/backgrounds/<topic>`, their copy and what each scene is built with
live in `src/lib/topics.ts`. The sitemap, `robots.txt` and `/llms.txt` build
themselves from those and the registry. After adding a background, put it in the
topics it fits, and in `WEBGL`, `THREE` or `MOTION` if it uses them.

## Sponsors

The only thing still sold: a permanent card on the home page, `SPONSOR_SLOTS`
of them, `SPONSOR_PRICE` each (in
`src/lib/sponsors.ts` and `src/lib/registry.ts`). Paid
on Dodo Payments' hosted checkout (`SPONSOR_CHECKOUT` in `src/lib/sponsors.ts`).
The form on `/sponsor` sends the product's name, website and one-line blurb
along as payment metadata: read them on the payment in the Dodo dashboard, then
add an entry to `SPONSORS`. Keep `SPONSOR_PRICE` equal to the price in Dodo.
`COFFEE_LINK` in the same file is a tip jar for visitors, not a way to buy a slot.
