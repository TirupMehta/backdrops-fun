"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Icon } from "@/components/ui/icons";
import PreviewClip from "@/components/ui/PreviewClip";
import { SPONSORS, SPONSOR_SLOTS } from "@/lib/sponsors";

const TONES = [
  { card: "bg-black text-white", sub: "text-white/60", line: "border-white/20", cta: "chrome" },
  { card: "bg-[#222327] text-white", sub: "text-white/65", line: "border-white/20", cta: "chrome" },
  { card: "bg-white text-black", sub: "text-black/60", line: "border-black/10", cta: "chrome" },
];

type Slot = { name: string; blurb: string; url: string; sponsored: boolean };

const SLOTS: Slot[] = [
  ...SPONSORS.map((s) => ({ ...s, sponsored: true })),
  ...Array.from({ length: Math.max(0, SPONSOR_SLOTS - SPONSORS.length) }, () => ({
    name: "Your product here",
    blurb: "Reach people who design and build for the web.",
    url: "/sponsor",
    sponsored: false,
  })),
];

/** Real sponsors first, open slots after. Sits behind the gallery until it lifts. */
export function SponsorsSection({ curtain, shade }: { curtain: RefObject<HTMLElement | null>; shade: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = () => {
    const el = track.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  /* On a wide screen every card already fits, and neither arrow has anywhere to go. */
  useEffect(() => {
    const box = new ResizeObserver(measure);
    if (track.current) box.observe(track.current);
    return () => box.disconnect();
  }, []);
  const step = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 8), behavior: "smooth" });
  };
  /* Tabbing in while the cards still cover this section would hide the focus. */
  const reveal = () => {
    const bottom = curtain.current?.getBoundingClientRect().bottom ?? 0;
    if (bottom > 100) window.scrollBy({ top: bottom - 80 });
  };

  const arrow =
    "grid h-10 w-10 cursor-pointer place-items-center rounded-full border-2 border-line transition-opacity disabled:cursor-default disabled:opacity-40";

  return (
    <section
      aria-label="Sponsors"
      onFocusCapture={reveal}
      className="relative bottom-0 bg-bg pb-24 pt-28 md:sticky md:flex md:min-h-dvh md:flex-col md:justify-center md:pb-16"
    >
      {shade}
      <div className="px-4 text-center">
        <h2 className="text-balance text-[24px] font-[450] leading-tight">Put your product in front of builders.</h2>
        <p className="mx-auto mt-2 max-w-[400px] text-[16px] text-muted">$100 once, for a permanent slot.</p>
        <Link href="/sponsor" className="btn chrome mt-7">
          Become a sponsor
        </Link>
      </div>

      <div className="mt-16 flex items-center justify-between px-6 md:px-[112px]">
        <h2 className="flex items-center gap-2.5 text-[22px] font-[450]">
          Sponsors
          <span className="rounded-md border border-line px-1.5 font-mono text-[12px] text-muted">{SLOTS.length}</span>
        </h2>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous sponsor" disabled={edge.start} onClick={() => step(-1)} className={arrow}>
            <Icon name="left" size={20} />
          </button>
          <button type="button" aria-label="Next sponsor" disabled={edge.end} onClick={() => step(1)} className={arrow}>
            <Icon name="right" size={20} />
          </button>
        </div>
      </div>

      <div
        ref={track}
        onScroll={measure}
        className="mt-6 flex snap-x gap-2 overflow-x-auto px-2 [scrollbar-width:none] scroll-px-2 md:px-[88px] md:scroll-px-[88px]"
      >
        {SLOTS.map((s, i) => {
          const t = TONES[i % TONES.length];
          return (
            <article
              key={s.sponsored ? s.url : `open-${i}`}
              className={`flex h-[312px] w-[86vw] max-w-[628px] shrink-0 snap-start flex-col rounded-[32px] p-4 ${t.card}`}
            >
              <span className={`grid h-12 w-12 place-items-center rounded-2xl border-2 ${t.line}`}>
                <Icon name={s.sponsored ? "external" : "plus"} />
              </span>
              <div className="mt-auto px-4 pb-8">
                <p className="text-[16px] font-[450]">{s.name}</p>
                <p className={`mt-1 text-[16px] ${t.sub}`}>{s.blurb}</p>
              </div>
              <Link
                href={s.url}
                {...(s.sponsored ? { target: "_blank", rel: "sponsored noopener noreferrer" } : {})}
                className={`flex h-12 w-fit items-center rounded-full px-5 text-[15px] font-[450] ${t.cta}`}
              >
                {s.sponsored ? `Visit ${s.name}` : "Claim slot"}
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

const DISMISSED = "backdrops:sponsor-toast";

/** Small dismissible sponsor card in the corner. Stays closed for the session. */
export function SponsorToast({ hidden = false }: { hidden?: boolean }) {
  const [open, setOpen] = useState(false);
  const s = SLOTS[0];

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (sessionStorage.getItem(DISMISSED)) return;
      } catch {
        /* storage is blocked; show it anyway */
      }
      setOpen(true);
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  if (!open || !s) return null;

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(DISMISSED, "1");
    } catch {
      /* it will come back on the next page load */
    }
  };

  return (
    <aside
      aria-label="Sponsor"
      inert={hidden}
      className={`fixed bottom-6 right-6 z-40 hidden w-64 rounded-[18px] bg-bg p-1.5 transition duration-300 ease-out md:block starting:translate-y-4 starting:opacity-0 ${hidden ? "translate-y-4 opacity-0" : ""}`}
    >
      <Link href={s.url} {...(s.sponsored ? { target: "_blank", rel: "sponsored noopener noreferrer" } : {})} className="block">
        <div className="relative grid h-[137px] place-items-center overflow-hidden rounded-xl">
          <PreviewClip slug="saturn" sizes="256px" />
          <span className="relative text-[34px] tracking-[-0.03em] text-white">{s.sponsored ? s.name : "Your ad"}</span>
        </div>
        <div className="px-4 pb-3.5 pt-4 text-[13px] leading-[1.6]">
          <p className="flex items-center gap-2 text-muted">
            {s.sponsored ? s.name : "Sponsor"}
            <span className="rounded-md bg-tag text-black px-1.5 font-mono text-[10px] font-medium">
              {s.sponsored ? "Sponsored" : "Open slot"}
            </span>
          </p>
          <p className="mt-1">{s.blurb}</p>
        </div>
      </Link>
      <button
        type="button"
        onClick={close}
        aria-label="Dismiss sponsor"
        className="absolute right-2.5 top-2.5 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-tag text-black"
      >
        <Icon name="close" size={14} />
      </button>
    </aside>
  );
}
