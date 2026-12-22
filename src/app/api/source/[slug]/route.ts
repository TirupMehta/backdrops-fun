import { LIMITS, rateLimited } from "@/lib/rate-limit";
import { downloadable } from "@/lib/registry";
import { readBackgroundSource } from "@/lib/source";

/** The complete source of one background. Free for anyone. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const over = await rateLimited(req, LIMITS.source);
  if (over) return over;

  const meta = downloadable((await params).slug);
  // Video-only scenes have no web code to hand over.
  if (!meta?.file) return new Response("Not found", { status: 404 });

  const origin = new URL(req.url).origin;
  const notes = meta.assets?.length
    ? `/* This scene also needs these files, kept at the same paths in your public folder:\n${meta.assets.map((a) => `     ${origin}${a}`).join("\n")} */\n`
    : "";
  return new Response(notes + (await readBackgroundSource(meta.file)), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      // Only a deploy changes this, and a deploy clears Vercel's cache.
      "cache-control": "public, max-age=300, s-maxage=86400",
    },
  });
}
