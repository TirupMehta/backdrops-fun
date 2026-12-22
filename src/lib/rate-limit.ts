import "server-only";
import { createHash } from "node:crypto";

type Limit = { name: string; max: number; seconds: number };

/** Requests allowed per visitor. Roomy enough to browse, or download, the whole library in one go. */
export const LIMITS = {
  video: { name: "video", max: 60, seconds: 600 },
  source: { name: "source", max: 120, seconds: 60 },
  prompt: { name: "prompt", max: 120, seconds: 60 },
} satisfies Record<string, Limit>;

/** Counts for this server instance: key -> hits, dropped when their window ends. */
const memory = new Map<string, { hits: number; ends: number }>();
const MOST_KEYS = 10_000;

function countHere(key: string, ends: number) {
  const now = Date.now();
  if (memory.size >= MOST_KEYS) {
    for (const [k, v] of memory) if (v.ends <= now) memory.delete(k);
    // Still full: let go of the oldest rather than grow without end.
    for (const k of memory.keys()) {
      if (memory.size < MOST_KEYS) break;
      memory.delete(k);
    }
  }
  const entry = memory.get(key) ?? { hits: 0, ends };
  entry.hits++;
  memory.set(key, entry);
  return entry.hits;
}

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

/** The same count, shared by every server instance. Null when Redis is not set up or not answering. */
async function countShared(key: string, seconds: number): Promise<number | null> {
  if (!REDIS_URL || !REDIS_TOKEN) return null;
  try {
    const res = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: { authorization: `Bearer ${REDIS_TOKEN}` },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, seconds]]),
      signal: AbortSignal.timeout(500),
      cache: "no-store",
    });
    const hits = res.ok ? (await res.json())[0]?.result : null;
    return typeof hits === "number" ? hits : null;
  } catch {
    return null;
  }
}

/**
 * Who is asking. Vercel sets this header itself, so it can be trusted there.
 * One IPv6 customer usually holds a whole /64, so those count as one visitor.
 */
function visitor(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!ip.includes(":") || ip.includes(".")) return ip.replace(/^.*:/, "");
  return [...ip.split("::")[0].split(":"), "0", "0", "0", "0"].slice(0, 4).map((g) => g || "0").join(":");
}

/** Returns the 429 to send when a visitor is over the limit, or null to carry on. */
export async function rateLimited(req: Request, { name, max, seconds }: Limit): Promise<Response | null> {
  const size = seconds * 1000;
  const slot = Math.floor(Date.now() / size);
  const ends = (slot + 1) * size;
  // Addresses are only ever kept hashed.
  const who = createHash("sha256").update(visitor(req)).digest("base64url").slice(0, 22);
  const key = `backdrops:${name}:${who}:${slot}`;

  const hits = (await countShared(key, seconds)) ?? countHere(key, ends);
  if (hits <= max) return null;

  const wait = Math.max(1, Math.ceil((ends - Date.now()) / 1000));
  return new Response(`Too many requests. Try again in ${wait} seconds.`, {
    status: 429,
    headers: { "retry-after": String(wait), "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" },
  });
}
