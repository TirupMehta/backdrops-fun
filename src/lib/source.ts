import { readFile } from "node:fs/promises";
import path from "node:path";

const ROOT = () => path.join(process.cwd(), "src", "components", "backgrounds");

/** Local relative imports, e.g. `from "./scenes/Meadow"`. */
const LOCAL = /from\s+["'](\.\/[^"']+)["']/g;

async function read(rel: string) {
  return readFile(path.join(ROOT(), rel), "utf8");
}

/**
 * A background plus every local file it pulls in, in dependency order.
 *
 * The wrappers are thin — the engines live in scenes/ — so copying the
 * wrapper alone would hand you a broken import. This walks the local
 * imports so the Copy button gives you something that actually runs.
 */
export async function readBackgroundBundle(file: string) {
  const seen = new Set<string>();
  const out: { path: string; code: string }[] = [];

  async function walk(rel: string) {
    if (seen.has(rel)) return;
    seen.add(rel);

    const code = await read(rel);

    for (const m of code.matchAll(LOCAL)) {
      const spec = m[1];
      const resolved = path.normalize(path.join(path.dirname(rel), spec));
      for (const ext of [".tsx", ".ts", ""]) {
        try {
          await read(resolved + ext);
          await walk(resolved + ext);
          // An .mjs engine carries its types in a file beside it.
          if (resolved.endsWith(".mjs")) await walk(resolved.replace(/\.mjs$/, ".d.mts")).catch(() => {});
          break;
        } catch {
          /* not this extension */
        }
      }
    }

    out.push({ path: rel, code });
  }

  await walk(file);
  return out;
}

/** The bundle as one copyable block, each file under its own path banner. */
export async function readBackgroundSource(file: string) {
  const files = await readBackgroundBundle(file);

  if (files.length === 1) return files[0].code;

  const header = [
    "/* " + "=".repeat(68),
    `   ${files.length} files. Keep the paths: the imports between them are relative.`,
    ...files.map((f) => `     components/backgrounds/${f.path}`),
    "   " + "=".repeat(68) + " */",
    "",
  ].join("\n");

  return (
    header +
    files
      .map((f) => `\n/* ── components/backgrounds/${f.path} ${"─".repeat(Math.max(0, 50 - f.path.length))} */\n${f.code}`)
      .join("\n")
  );
}
