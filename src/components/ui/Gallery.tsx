"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import PreviewClip from "@/components/ui/PreviewClip";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader from "@/components/ui/SiteHeader";
import { SponsorsSection, SponsorToast } from "@/components/ui/Sponsors";
import ChromeText from "@/components/ui/ChromeText";
import { FAMILIES, FAMILY_LABEL, type BackgroundMeta, type Family } from "@/lib/registry";
import { COPY_LABEL, useCopySource } from "@/lib/useCopySource";

const ROUND =
  "grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full bg-fill text-muted transition-colors hover:bg-fill-hover hover:text-fg";

/** The few facts a card shows. The rest of a background's details stay on the server. */
export type CardMeta = Pick<BackgroundMeta, "slug" | "name" | "family" | "description" | "videoOnly" | "previewOnly">;

/** A framed preview with its name and actions underneath, after the RewampUI archive cards. */
function Card({ meta, first }: { meta: CardMeta; first: boolean }) {
  const { state, warm, copy } = useCopySource(meta.slug, meta.videoOnly ? "prompt" : "source");

  return (
    <article
      id={meta.slug}
      className="group relative scroll-mt-[96px] rounded-[28px] border border-white/[0.07] bg-[#111214] p-2.5 transition-colors hover:border-white/[0.14]"
    >
      <div className="relative isolate aspect-video overflow-hidden rounded-[20px] bg-black">
        <PreviewClip slug={meta.slug} alt={`${meta.name}: ${meta.description}`} eager={first} className="transition-transform duration-500 ease-out group-hover:scale-[1.02]" />
        <Link href={`/${meta.slug}`} tabIndex={-1} aria-hidden="true" className="absolute inset-0" />
      </div>

      <div className="flex items-center gap-3 px-3 pb-3 pt-5">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[18px] font-semibold tracking-[-0.01em]">
            <Link href={`/${meta.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {meta.name}
            </Link>
          </h3>
          <p className="mt-0.5 font-mono text-[12px] text-muted">
            {FAMILY_LABEL[meta.family]}
            {meta.previewOnly ? " · Preview only" : ""}
          </p>
        </div>
        {meta.previewOnly ? null : (
          <button
            type="button"
            onClick={copy}
            onPointerEnter={warm}
            onFocus={warm}
            aria-label={`${COPY_LABEL[state]}: ${meta.name}`}
            title={state === "idle" && meta.videoOnly ? "Copy prompt" : COPY_LABEL[state]}
            className={`${ROUND} relative z-10`}
          >
            <Icon name={state === "copied" ? "check" : state === "idle" ? "copy" : "alert"} size={16} />
          </button>
        )}
        <span aria-hidden="true" className={`${ROUND} group-hover:bg-fg group-hover:text-black`}>
          <Icon name="arrow" size={16} />
        </span>
        <span role="status" className="sr-only">
          {state === "idle" ? "" : COPY_LABEL[state]}
        </span>
      </div>
    </article>
  );
}

type Filter = Family | "all";

/** One row of categories. Centred on desktop, scrolls sideways on smaller screens. */
function Filters({ items, active, onChange }: { items: CardMeta[]; active: Filter; onChange: (f: Filter) => void }) {
  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="flex gap-1 overflow-x-auto px-4 py-3 [scrollbar-width:none] lg:flex-wrap lg:justify-center"
    >
      {(["all", ...FAMILIES] as const).map((f) => {
        const count = f === "all" ? items.length : items.filter((i) => i.family === f).length;
        if (!count) return null;
        const on = active === f;
        return (
          <button
            key={f}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(f)}
            className={`flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-[15px] font-[450] ${
              on ? "chrome" : "text-muted transition-colors hover:bg-fill hover:text-fg"
            }`}
          >
            {f === "all" ? "All" : FAMILY_LABEL[f]}
            <span className="font-mono text-[12px]">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

/** A stack of full-width cards that lifts like a curtain off the sponsor section. */
export default function Gallery({ items, children }: { items: CardMeta[]; children?: ReactNode }) {
  const [active, setActive] = useState<Filter>("all");
  const groups = FAMILIES.filter((f) => active === "all" || active === f)
    .map((family) => ({ family, list: items.filter((i) => i.family === family) }))
    .filter((g) => g.list.length);
  const curtain = useRef<HTMLElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const [atSponsors, setAtSponsors] = useState(false);

  /* The sponsor section brightens as the curtain lifts off it. */
  useEffect(() => {
    const dim = () => {
      const lifted = 1 - (curtain.current?.getBoundingClientRect().bottom ?? 0) / window.innerHeight;
      if (shade.current) shade.current.style.opacity = String(Math.min(0.8, Math.max(0, 0.8 - lifted)));
      setAtSponsors(lifted > 0.35);
    };
    dim();
    window.addEventListener("scroll", dim, { passive: true });
    window.addEventListener("resize", dim);
    return () => {
      window.removeEventListener("scroll", dim);
      window.removeEventListener("resize", dim);
    };
  }, []);

  return (
    <>
      <SiteHeader active="library" />
      <div className="relative">
        <main ref={curtain} className="relative z-10 rounded-b-[36px] bg-bg pb-24">
          <div className="hero">
            <div className="hero-grid">
              <h1 className="contents">
                <span className="hero-lead">3D bgs?</span>
                <span className="hero-word">
                  <ChromeText word="Backdrops" className="block aspect-[1000/245] w-full" />
                </span>
              </h1>
              <p className="hero-copy">Free 3D and animated backgrounds for your site. Get the prompt, code and video.</p>
            </div>
          </div>

          <Filters items={items} active={active} onChange={setActive} />

          <div className="mx-auto max-w-[1680px] space-y-16 px-3 pt-8 md:space-y-20 md:px-5">
            {groups.map(({ family, list }) => (
              <section key={family} aria-labelledby={`${family}-title`}>
                <h2 id={`${family}-title`} className="mb-5 flex items-baseline gap-2.5 px-3 text-[28px] tracking-[-0.02em]">
                  {FAMILY_LABEL[family]}
                  <span className="font-mono text-[13px] tracking-normal text-muted">{list.length}</span>
                </h2>
                <div className="grid gap-5 lg:grid-cols-2">
                  {list.map((meta) => (
                    <Card key={meta.slug} meta={meta} first={meta === groups[0].list[0]} />
                  ))}
                </div>
              </section>
            ))}
          </div>

          {children}

          <div className="flex flex-col items-center gap-12 pt-20">
            <p className="text-center font-mono text-[14px] font-medium leading-[1.84] text-white/50">
              backdrops
              <br />
              by palakonweb
            </p>
            <Link href="/pricing" className="btn border-2 border-line hover:bg-fill">
              Free and open source
            </Link>
          </div>
        </main>

        <SponsorsSection
          curtain={curtain}
          shade={<div ref={shade} style={{ opacity: 0.8 }} className="pointer-events-none absolute inset-0 z-10 bg-black" />}
        />
      </div>
      <SiteFooter />
      {/* The corner card steps aside where the sponsor cards themselves are on screen. */}
      <SponsorToast hidden={atSponsors} />
    </>
  );
}
