import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader, { LostScene } from "@/components/ui/SiteHeader";
import TopicLinks from "@/components/ui/TopicLinks";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative flex min-h-svh items-end overflow-hidden bg-black">
          <LostScene />
          {/* Keeps the words readable, and lets the scene run into the page below. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-bg via-bg/50 via-35% to-transparent to-70%" />
          <div className="relative mx-auto w-full max-w-[1200px] px-6 pb-16 pt-[55svh] md:pb-20">
            <h1 className="max-w-[12ch] text-balance text-[clamp(40px,7vw,84px)] leading-[1] tracking-[-0.03em]">This page fell into a black hole.</h1>
            <p className="mt-5 max-w-[46ch] text-[18px] leading-relaxed text-fg/80">
              Error 404: there&apos;s nothing at this address. The link may be old, or the background may have a new name.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/" className="btn chrome">
                Browse the library
              </Link>
              <Link href="/singularity" className="btn btn-quiet backdrop-blur-md">
                Get this background
              </Link>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-[1200px] px-6 pb-28 pt-12">
          <h2 className="text-[20px] font-medium">Or start with a collection</h2>
          <TopicLinks />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
