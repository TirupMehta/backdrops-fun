"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { OPEN_SEARCH_EVENT } from "@/components/ui/CommandPalette";
import Logo from "@/components/ui/Logo";
import { Icon } from "@/components/ui/icons";

const ITEM =
  "flex h-12 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-5 text-[15px] font-[450] transition-colors hover:bg-fill";

const LINKS = [
  { id: "library", label: "Library", icon: "library", href: "/" },
  { id: "pricing", label: "Open Source", icon: "tag", href: "/pricing" },
  { id: "sponsor", label: "Sponsor", icon: "heart", href: "/sponsor" },
] as const;

const openSearch = () => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));

/** Three floating capsules on desktop, one collapsible bar on phones. */
export default function SiteHeader({ active }: { active?: "library" | "pricing" | "sponsor" }) {
  const [open, setOpen] = useState(false);

  const links = LINKS.map((l) => (
    <Link
      key={l.id}
      href={l.href}
      aria-current={active === l.id ? "page" : undefined}
      onClick={() => setOpen(false)}
      className={`${ITEM} ${active === l.id ? "bg-fill" : ""}`}
    >
      <Icon name={l.icon} size={18} />
      {l.label}
    </Link>
  ));

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 p-4">
      <div className="hidden grid-cols-[1fr_auto_1fr] items-start md:grid">
        <div className="capsule pointer-events-auto justify-self-start">
          <Link href="/" aria-label="backdrops, home" className={`${ITEM} px-2`}>
            <Logo />
          </Link>
        </div>
        <nav aria-label="Main" className="capsule capsule-chrome pointer-events-auto flex gap-1 justify-self-center">
          {links}
        </nav>
        <div className="capsule pointer-events-auto justify-self-end">
          <button type="button" onClick={openSearch} className={ITEM}>
            <Icon name="search" size={18} />
            Search
          </button>
        </div>
      </div>

      <div className="capsule capsule-chrome pointer-events-auto md:hidden">
        <div className="flex items-center justify-between">
          <Link href="/" onClick={() => setOpen(false)} aria-label="backdrops, home" className={`${ITEM} px-3`}>
            <Logo />
          </Link>
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="mr-1 grid h-12 w-12 cursor-pointer place-items-center rounded-full"
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
        {open ? (
          <nav id="mobile-menu" aria-label="Main" className="flex flex-col gap-1 pt-1">
            {links}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openSearch();
              }}
              className={ITEM}
            >
              <Icon name="search" size={18} />
              Search
            </button>
          </nav>
        ) : null}
      </div>
    </header>
  );
}

/**
 * The black hole behind the 404 page, downloaded only there. It lives in this
 * file because a file of its own makes the bundler give every page a second
 * copy of the header and footer.
 */
export const LostScene = dynamic(() => import("@/components/backgrounds/Singularity"));
