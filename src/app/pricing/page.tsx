import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader from "@/components/ui/SiteHeader";
import { BACKGROUNDS } from "@/lib/registry";
import { pageMeta } from "@/lib/seo";
import { COFFEE_LINK } from "@/lib/sponsors";

const DOWNLOADABLE = BACKGROUNDS.filter((b) => !b.previewOnly);
const COUNT = DOWNLOADABLE.length;
const PREVIEW_ONLY = BACKGROUNDS.filter((b) => b.previewOnly);

export const metadata: Metadata = pageMeta({
  title: "Free, Open Source Animated Backgrounds",
  description: `Free prompts, code and videos for ${COUNT} animated backgrounds. No account, no licence key.`,
  path: "/pricing",
});

const INCLUDED: [string, ReactNode][] = [
  ["Prompt", "A detailed prompt for each scene. Paste it into your AI tool to make your own version."],
  [
    "Code",
    "The full React and TypeScript source for every one of them.",
  ],
  ["Video", "A widescreen MP4 of each animation, for places that can't run code."],
  ["Cost", "Free, no account and no licence key. Use them in any number of personal and client projects."],
  ["Source", <a key="repo" href="https://github.com/palakonweb/backdrops-fun" className="-my-3 inline-block py-3 underline underline-offset-4 transition-colors hover:text-fg">github.com/palakonweb/backdrops-fun</a>],
];

export default function PricingPage() {
  return (
    <>
      <SiteHeader active="pricing" />
      <main className="mx-auto max-w-[720px] px-6 pb-28 pt-[160px] md:px-0">
        <h1 className="text-balance text-[clamp(40px,7vw,72px)] leading-[1.02] tracking-[-0.03em]">
          Free and open source.
        </h1>
        <p className="mt-6 text-[18px] leading-relaxed text-muted">
          Get the prompt, the code and the video for {COUNT} animated backgrounds, and every one we add next. No paywall, no sign-in.
        </p>
        <dl className="mt-10 text-[16px]">
          {INCLUDED.map(([t, d]) => (
            <div key={t} className="grid gap-1 border-t-2 border-line py-5 sm:grid-cols-[160px_1fr]">
              <dt className="font-medium">{t}</dt>
              <dd className="leading-relaxed text-muted">{d}</dd>
            </div>
          ))}
        </dl>
        {PREVIEW_ONLY.length > 0 ? (
          <div className="mt-10 border-t-2 border-line pt-5">
            <h2 className="text-[20px] font-medium">Why some are preview only</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-muted">
              {PREVIEW_ONLY.map((b) => b.name).join(", ")} aren&apos;t ours to give out — their code was ported from
              another project under terms that don&apos;t allow redistribution. You can still watch them here; just not
              copy them.
            </p>
          </div>
        ) : null}
        <div className="mt-10 border-t-2 border-line pt-5">
          <h2 className="text-[20px] font-medium">Keep it going</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-muted">
            If backdrops is useful to you, buy me a coffee, or sponsor it and put your product on the home page.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={COFFEE_LINK} target="_blank" rel="noopener noreferrer" className="btn btn-light">
              Buy me a coffee
            </a>
            <Link href="/sponsor" className="btn btn-quiet">
              Become a sponsor
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
