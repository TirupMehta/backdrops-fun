import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader from "@/components/ui/SiteHeader";
import TopicLinks from "@/components/ui/TopicLinks";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[720px] px-6 pb-28 pt-[160px] md:px-0">
        <p className="font-mono text-[14px] text-muted">404</p>
        <h1 className="mt-4 text-balance text-[clamp(40px,7vw,72px)] leading-[1.02] tracking-[-0.03em]">There&apos;s no page here.</h1>
        <p className="mt-6 text-[18px] leading-relaxed text-muted">The link may be old, or the background may have a new name.</p>
        <Link href="/" className="btn chrome mt-8">
          Browse the library
        </Link>
        <h2 className="mt-20 text-[20px] font-medium">Or start with a collection</h2>
        <TopicLinks />
      </main>
      <SiteFooter />
    </>
  );
}
