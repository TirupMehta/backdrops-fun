import { buildPrompt } from "@/content/prompts";
import { LIMITS, rateLimited } from "@/lib/rate-limit";
import { downloadable } from "@/lib/registry";

/** The prompt that recreates one background. Free for anyone. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const over = await rateLimited(req, LIMITS.prompt);
  if (over) return over;

  const meta = downloadable((await params).slug);
  const prompt = meta && buildPrompt(meta);
  if (!prompt) return new Response("Not found", { status: 404 });
  return new Response(prompt, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      // Only a deploy changes this, and a deploy clears Vercel's cache.
      "cache-control": "public, max-age=300, s-maxage=86400",
    },
  });
}
