"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BACKGROUNDS, FAMILY_LABEL } from "@/lib/registry";
import { engineOf, TOPICS } from "@/lib/topics";

type Item = { label: string; hint: string; href: string; /** Other words that should find it. */ also?: string };

const PAGES: Item[] = [
  { label: "Library", hint: "Page", href: "/" },
  { label: "Open Source", hint: "Page", href: "/pricing", also: "pricing free licence" },
  { label: "Sponsor", hint: "Page", href: "/sponsor" },
];

/** A searchable list of every page and background. */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const items = useMemo<Item[]>(() => {
    const all: Item[] = [
      ...PAGES,
      ...BACKGROUNDS.map((b) => ({ label: b.name, hint: FAMILY_LABEL[b.family], href: `/${b.slug}`, also: engineOf(b) })),
      ...TOPICS.map((t) => ({ label: t.name, hint: "Collection", href: `/backgrounds/${t.slug}` })),
    ];
    const needle = q.trim().toLowerCase();
    return needle ? all.filter((i) => `${i.label} ${i.hint} ${i.also ?? ""}`.toLowerCase().includes(needle)) : all;
  }, [q]);

  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    input.current?.focus();
    // Hold the page still behind the dialog, without a jump where the scrollbar was.
    const root = document.documentElement, gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    root.style.paddingRight = gap ? `${gap}px` : "";
    return () => {
      root.style.overflow = root.style.paddingRight = "";
      // Hand the focus back to whatever opened it.
      from?.focus?.({ preventScroll: true });
    };
  }, []);

  /* Caught before the page's own shortcuts, so Escape closes only the dialog. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === "Tab") {
        // The input is the only stop in here.
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const go = (item?: Item) => {
    if (!item) return;
    onClose();
    router.push(item.href);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 pt-[14vh] backdrop-blur-sm transition-opacity duration-200 starting:opacity-0"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-[520px] overflow-hidden rounded-3xl border-2 border-line bg-bg transition duration-300 ease-out starting:-translate-y-3 starting:scale-[0.97] starting:opacity-0 motion-reduce:transition-none"
      >
        <input
          ref={input}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) => Math.min(c + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) => Math.max(c - 1, 0));
            } else if (e.key === "Enter") go(items[cursor]);
          }}
          placeholder="Search by name or category…"
          aria-label="Search backgrounds and pages"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={items.length ? `result-${cursor}` : undefined}
          autoComplete="off"
          spellCheck={false}
          className="w-full border-b-2 border-line bg-transparent px-5 py-4 text-[16px] text-fg !outline-none placeholder:text-muted"
        />
        <ul id="search-results" role="listbox" aria-label="Results" tabIndex={-1} className="max-h-[320px] overflow-y-auto p-2">
          {items.map((it, i) => (
            <li
              key={it.href}
              id={`result-${i}`}
              role="option"
              aria-selected={i === cursor}
              ref={(el) => {
                if (i === cursor) el?.scrollIntoView({ block: "nearest" });
              }}
              onMouseMove={() => setCursor(i)}
              onClick={() => go(it)}
              className={`flex cursor-pointer items-center justify-between rounded-2xl px-4 py-2.5 text-[14px] ${
                i === cursor ? "bg-fill text-fg" : "text-muted"
              }`}
            >
              <span>{it.label}</span>
              <span className="font-mono text-[12px] text-muted">{it.hint}</span>
            </li>
          ))}
        </ul>
        <p role="status" className={items.length ? "sr-only" : "px-4 pb-8 pt-4 text-center text-[14px] text-muted"}>
          {items.length ? `${items.length} results` : `Nothing matches “${q.trim()}”. Try a place, an animal or a tool.`}
        </p>
      </div>
    </div>
  );
}
