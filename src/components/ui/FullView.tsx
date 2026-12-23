"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import BackgroundStage from "@/components/ui/BackgroundStage";
import { Icon } from "@/components/ui/icons";
import Swatches from "@/components/ui/Swatches";
import { FAMILY_LABEL, type BackgroundMeta } from "@/lib/registry";
import { COPY_LABEL, useCopySource } from "@/lib/useCopySource";

const ROUND =
  "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-fill transition-colors hover:bg-fill-hover";
/** iPhones can only show video full screen, so the button is left out there. */
const never = () => () => {};
const canFill = () => document.fullscreenEnabled;
const PANEL = "bg-[#101012] lg:border-r lg:border-dashed lg:border-white/25";

/**
 * Details in a sidebar, the live scene floating over a blurred gallery.
 * On phones the scene sits between the title bar and its details.
 */
export default function FullView({
  meta,
  neighbours,
  backdrop,
  engine,
  packages,
  topics,
  promptText,
}: {
  meta: BackgroundMeta;
  neighbours: Record<"prev" | "next", { slug: string; name: string }>;
  /** Slugs whose previews fill the blurred gallery behind the scene. */
  backdrop: string[];
  /** What the scene is drawn with, e.g. "WebGL". */
  engine: string;
  /** npm packages the code needs besides React. */
  packages: string[];
  topics: { slug: string; name: string }[];
  promptText: string | null;
}) {
  const router = useRouter();
  const stage = useRef<HTMLDivElement>(null);
  const code = useCopySource(meta.slug);
  const prompt = useCopySource(meta.slug, "prompt");
  const back = `/#${meta.slug}`;
  const fills = useSyncExternalStore(never, canFill, () => true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Alt or Cmd with an arrow is the browser's own Back and Forward.
      if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      // Leave keys alone while the search dialog is open.
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === "Escape" && !document.fullscreenElement) router.push(back);
      if (e.key === "ArrowLeft") router.push(`/${neighbours.prev.slug}`);
      if (e.key === "ArrowRight") router.push(`/${neighbours.next.slug}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, neighbours, router]);

  return (
    <main className="grid min-h-dvh grid-rows-[auto_auto_1fr_auto] lg:h-dvh lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)_auto]">
      {/* ── title bar ── */}
      <header className={`${PANEL} sticky top-0 z-30 flex items-center gap-2 border-b border-dashed border-b-white/25 p-3 lg:static`}>
        <Link href={back} aria-label="Back to library" className={ROUND}>
          <Icon name="back" size={20} />
        </Link>
        <h1 className="min-w-0 flex-1 truncate pl-1.5 text-[17px] font-medium">{meta.name}</h1>
        <Link href={`/${neighbours.prev.slug}`} aria-label={`Previous: ${neighbours.prev.name}`} className={ROUND}>
          <Icon name="left" size={18} />
        </Link>
        <Link href={`/${neighbours.next.slug}`} aria-label={`Next: ${neighbours.next.name}`} className={ROUND}>
          <Icon name="right" size={18} />
        </Link>
      </header>

      {/* ── the live scene ── */}
      <div className="relative isolate flex items-center overflow-hidden p-3 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:p-10">
        <div aria-hidden="true" className="absolute -inset-6 -z-10 grid grid-cols-3 gap-4 opacity-50 blur-[10px]">
          {backdrop.map((slug) => (
            // Blurred, so a small copy looks the same.
            <Image key={slug} src={`/previews/${slug}.jpg`} alt="" width={128} height={72} sizes="64px" className="h-full min-h-0 w-full rounded-3xl object-cover" />
          ))}
        </div>
        {/* Clicking the gallery behind the scene goes back to it. */}
        <Link href={back} tabIndex={-1} aria-hidden="true" className="absolute inset-0 -z-10" />
        <div
          ref={stage}
          className="relative isolate mx-auto aspect-video w-full max-w-[calc((100dvh-170px)*16/9)] overflow-hidden rounded-3xl shadow-[0_30px_80px_-10px_rgb(0_0_0/0.7)] lg:max-w-[calc((100dvh-80px)*16/9)] lg:rounded-[36px] [&:fullscreen]:rounded-none"
          style={{ background: meta.bg ?? "#000" }}
        >
          {/* The still shows at once and the live scene covers it when it is ready. */}
          {meta.videoOnly ? null : (
            <Image src={`/previews/${meta.slug}.jpg`} alt="" fill sizes="(min-width: 1024px) calc(100vw - 420px), 100vw" loading="eager" fetchPriority="high" className="object-cover" />
          )}
          <BackgroundStage meta={meta} />
        </div>
      </div>

      {/* ── details ── */}
      <section aria-label="Details" className={`${PANEL} flex flex-col gap-10 p-5 lg:overflow-y-auto`}>
        <div>
          <p className="w-fit rounded-full bg-fill px-4 py-2 text-[15px] font-medium text-muted">{FAMILY_LABEL[meta.family]}</p>
          <p className="mt-6 text-[16px] leading-[1.65]">{meta.description}</p>
          {/* Only worth saying when something really was taken out. */}
          {meta.strippedFrom.startsWith("nothing") ? null : (
            <p className="mt-5 text-[16px] leading-[1.65] text-muted">Taken out of the original: {meta.strippedFrom.replace(/ removed$/, "")}.</p>
          )}
          {promptText ? (
            <details className="mt-6 border-t border-line pt-4 text-[15px]">
              <summary className="-my-2.5 cursor-pointer py-2.5 font-medium">Read the prompt</summary>
              <p className="mt-4 whitespace-pre-line break-words leading-[1.65] text-muted">{promptText}</p>
            </details>
          ) : null}
          {topics.length > 0 ? (
            <nav aria-label="More like this" className="mt-6 border-t border-line pt-4 text-[15px]">
              <p className="font-medium">More like this</p>
              <ul className="mt-2">
                {topics.map((t) => (
                  <li key={t.slug}>
                    <Link href={`/backgrounds/${t.slug}`} className="block py-1.5 text-muted transition-colors hover:text-fg">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>

        <div className="mt-auto">
          <dl className="border-t border-line text-[15px]">
            {[
              ["Created by", "palakonweb"],
              ["Includes", meta.previewOnly ? "Preview only" : meta.videoOnly ? "Prompt, video" : "Prompt, code, video"],
              ["Built with", engine],
              ...(meta.videoOnly || meta.previewOnly ? [] : [["Packages", packages.join(", ") || "None"]]),
              ["Colours", <Swatches key={meta.slug} slug={meta.slug} />],
            ].map(([term, value]) => (
              <div key={String(term)} className="flex min-h-11 items-center justify-between gap-4 border-b border-line">
                <dt className="text-muted">{term}</dt>
                <dd className="font-mono">{value}</dd>
              </div>
            ))}
          </dl>
          {fills ? (
            <button type="button" onClick={() => stage.current?.requestFullscreen().catch(() => {})} className="btn btn-quiet mt-5 h-12 w-full">
              Full screen
            </button>
          ) : null}
        </div>
      </section>

      {/* ── actions ── */}
      <div className={`${PANEL} sticky bottom-0 z-30 flex gap-2.5 border-t border-dashed border-t-white/25 p-3 lg:static`}>
        {meta.previewOnly ? (
          <Link href="/pricing" className="btn btn-quiet h-12 flex-1 px-4">
            Why this one&apos;s preview only
          </Link>
        ) : (
          <>
            <button type="button" onClick={prompt.copy} onPointerEnter={prompt.warm} onFocus={prompt.warm} className="btn btn-quiet h-12 flex-1 px-3">
              {prompt.state === "idle" ? "Prompt" : COPY_LABEL[prompt.state]}
            </button>
            {meta.videoOnly ? null : (
              <button type="button" onClick={code.copy} onPointerEnter={code.warm} onFocus={code.warm} className="btn chrome h-12 flex-1 px-3">
                {code.state === "idle" ? "Code" : COPY_LABEL[code.state]}
              </button>
            )}
            <a
              // The server names the file. Without a download attribute, an error is shown instead of being saved as a broken video.
              href={`/api/video/${meta.slug}`}
              aria-label="Download video"
              className={`btn h-12 px-4 ${meta.videoOnly ? "chrome flex-1" : "btn-quiet"}`}
            >
              <Icon name="download" size={20} />
              {meta.videoOnly ? "Video" : ""}
            </a>
          </>
        )}
        <span role="status" className="sr-only">
          {[prompt.state, code.state].filter((x) => x !== "idle").map((x) => COPY_LABEL[x]).join(" ")}
        </span>
      </div>
    </main>
  );
}
