import { BACKGROUNDS } from "@/lib/registry";
import { abs } from "@/lib/seo";
import { engineOf, TOPICS } from "@/lib/topics";

/** A plain-text map of the site for AI assistants. See llmstxt.org. */
export function GET() {
  const body = `# Backdrops

> A free library of ${BACKGROUNDS.length} animated and 3D backgrounds for websites, made by Palak Sharma (palakonweb). Every one comes with an AI prompt, a video, and its React and TypeScript source. No account or payment.

- Licence: MIT.
- Built with Three.js, WebGL or Canvas 2D, as listed for each background.
- To use one: put the component inside a container with position: relative and overflow: hidden, then place content above it.
- Plain-text prompt: ${abs("/api/prompt/{slug}")}
- Source code: ${abs("/api/source/{slug}")}
- MP4 video: ${abs("/api/video/{slug}")}

## Collections

${TOPICS.map((t) => `- [${t.title}](${abs(`/backgrounds/${t.slug}`)}): ${t.description}`).join("\n")}

## Backgrounds

${BACKGROUNDS.map((b) => `- [${b.name}](${abs(`/${b.slug}`)}): ${b.description} (${b.previewOnly ? "Preview only" : b.videoOnly ? "Prompt and video" : `${engineOf(b)}; prompt, code and video`})`).join("\n")}

## Optional

- [Open source and licence](${abs("/pricing")})
- [Sponsor](${abs("/sponsor")})
- [Privacy policy, and where the ideas come from](${abs("/privacy")})
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
