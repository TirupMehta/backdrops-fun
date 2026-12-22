import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { signedLink } from "@/lib/r2";
import { LIMITS, rateLimited } from "@/lib/rate-limit";
import { downloadable } from "@/lib/registry";

/**
 * The full-size recording of one background. Free for anyone. Sends the browser
 * to a short-lived R2 link, or streams content/videos when R2 isn't set up.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const over = await rateLimited(req, LIMITS.video);
  if (over) return over;

  const meta = downloadable((await params).slug);
  if (!meta) return new Response("Not found", { status: 404 });
  const name = `${meta.slug}.mp4`;

  const location = await signedLink(name, { expiresIn: 3600, saveAs: name });
  if (location) return new Response(null, { status: 307, headers: { location, "cache-control": "no-store" } });

  const file = path.join(process.cwd(), "content", "videos", name);
  const info = await stat(file).catch(() => null);
  if (!info) return new Response("Video not available", { status: 404 });
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
    headers: {
      "content-type": "video/mp4",
      "content-disposition": `attachment; filename="${name}"`,
      "content-length": String(info.size),
    },
  });
}
