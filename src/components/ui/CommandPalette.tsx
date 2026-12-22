"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

export const OPEN_SEARCH_EVENT = "backdrops:open-search";

/* The dialog lists the whole library, so it is only fetched when someone searches. */
const SearchDialog = dynamic(() => import("./SearchDialog"), { ssr: false });

/** ⌘K / Ctrl+K / "/" opens a searchable list of every page and background. */
export default function CommandPalette() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, show);
    };
  }, []);

  return open ? <SearchDialog onClose={() => setOpen(false)} /> : null;
}
