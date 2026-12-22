"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CopyKind = "source" | "prompt";
export type CopyState = "idle" | "copied" | "failed" | "limited";

export const COPY_LABEL: Record<CopyState, string> = {
  idle: "Copy code",
  copied: "Copied",
  failed: "Copy failed",
  limited: "Try in a minute",
};

class Limited extends Error {}

/** Everything fetched so far, so nothing is asked for twice. A failure is forgotten, to be tried again. */
const loaded = new Map<string, Promise<string>>();

function load(kind: CopyKind, slug: string) {
  const path = `/api/${kind}/${slug}`;
  let text = loaded.get(path);
  if (!text) {
    text = fetch(path).then((res) => {
      if (res.status === 429) throw new Limited();
      if (!res.ok) throw new Error(`${path} answered ${res.status}`);
      return res.text();
    });
    text.catch(() => loaded.delete(path));
    loaded.set(path, text);
  }
  return text;
}

/** For browsers without the Clipboard API, and pages on plain http. */
function copyBySelecting(text: string) {
  const from = document.activeElement as HTMLElement | null;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  document.body.appendChild(ta);
  ta.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    ta.remove();
    from?.focus?.({ preventScroll: true });
  }
}

async function write(text: Promise<string>) {
  /* Safari only allows a copy that starts inside the tap itself, so the
     clipboard is handed the promise rather than the finished text. */
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
      return true;
    } catch {
      /* not allowed here, or the fetch failed: the lines below find out which */
    }
  }
  const ready = await text;
  try {
    await navigator.clipboard.writeText(ready);
    return true;
  } catch {
    return copyBySelecting(ready);
  }
}

/** Copies a background's code or prompt. Call `warm` when someone reaches for the button, so the click need not wait. */
export function useCopySource(slug: string, kind: CopyKind = "source") {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const warm = useCallback(() => {
    load(kind, slug).catch(() => {});
  }, [slug, kind]);

  const copy = useCallback(async () => {
    const next = await write(load(kind, slug)).then(
      (ok): CopyState => (ok ? "copied" : "failed"),
      (e): CopyState => (e instanceof Limited ? "limited" : "failed"),
    );
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), next === "copied" ? 1800 : 3500);
  }, [slug, kind]);

  return { state, warm, copy };
}
