import type { ReactNode } from "react";
import type { Metadata } from "next";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader from "@/components/ui/SiteHeader";
import { pageMeta } from "@/lib/seo";

/** Change this whenever the words below change. */
const UPDATED = "23 December 2026";

export const metadata: Metadata = pageMeta({
  title: "Privacy Policy",
  description: "What Backdrops does and doesn't collect when you browse, copy or download, and where the ideas for the backgrounds come from.",
  path: "/privacy",
});

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-fg underline underline-offset-4 transition-colors hover:text-muted">
    {children}
  </a>
);

const ISSUES = "https://github.com/palakonweb/backdrops-fun/issues";
const X = "https://x.com/Palakonweb";

/* Every line here describes what the code does. If you add analytics, accounts,
   cookies or a new service, update this page with it. */
const SECTIONS: { id: string; title: string; body: ReactNode[] }[] = [
  {
    id: "collect",
    title: "What this site collects",
    body: [
      "Very little. There are no accounts and no advertising trackers, and the site sets no cookies.",
      <>
        To see which pages are useful, it uses <Out href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</Out>. For each visit that
        records the page, the time, the site you came from, your rough location (country, region and city), and your browser, system and type of device. I see
        totals, not individual people. Vercel tells visits apart with a code made from the request instead of a cookie, and discards it after 24 hours.
      </>,
      "To stop anyone overloading the site, it counts how many prompts, code files and videos each visitor asks for. The count is kept against a scrambled (hashed) form of your IP address, never the address itself. Each count covers 10 minutes at most. After that it is no longer used, and it is cleared as the server makes room or restarts.",
      "If you close the sponsor card on the home page, your browser remembers that until you close the tab. That note stays on your device.",
    ],
  },
  {
    id: "services",
    title: "Services that help run it",
    body: [
      <>
        The site is hosted by <Out href="https://vercel.com/legal/privacy-policy">Vercel</Out>, and video downloads come from{" "}
        <Out href="https://www.cloudflare.com/privacypolicy/">Cloudflare</Out>. Like any web host, they receive your IP address, your browser type and
        the page or file you asked for, so they can deliver it and keep the service secure. They handle those records under their own policies.
      </>,
    ],
  },
  {
    id: "payments",
    title: "Sponsoring and tips",
    body: [
      <>
        If you sponsor Backdrops, the website link you type is sent to{" "}
        <Out href="https://dodopayments.com/legal/privacy-policy">Dodo Payments</Out>, which runs the checkout. It comes back to me with your order and
        contact details, so I can put your card up and reply to you. Your product&apos;s name, link and a short line about it are then shown publicly on the site.
      </>,
      <>
        Tips go through <Out href="https://buymeacoffee.com/privacy-policy">Buy Me a Coffee</Out>. In both cases you pay on their site, and your card number
        never reaches this one.
      </>,
    ],
  },
  {
    id: "inspiration",
    title: "Where the backgrounds come from",
    body: [
      "All of the backgrounds in this library are inspired by things found on the internet, such as artwork, photos, videos and other websites. I don't claim the ideas behind them as my own, and credit for the originals belongs to the people who made them.",
      "The MIT licence covers the code shared here. It doesn't give you rights to anyone else's original artwork, name or brand. Backdrops isn't connected to or endorsed by the creators who inspired it.",
      <>
        If you think a background is too close to your work, send me a link to it and to your original. I&apos;ll look into it and add a credit, change the
        background or take it down.
      </>,
    ],
  },
  {
    id: "choices",
    title: "Your choices",
    body: [
      "You can ask what I hold about you, or ask me to correct or delete it. Unless you have sponsored, tipped or written to me, there is probably nothing to find.",
      "Links on this site lead to other websites, which have their own privacy policies.",
    ],
  },
  {
    id: "contact",
    title: "Contact",
    body: [
      <>
        Backdrops is made by Palak Sharma (palakonweb). For anything private, message <Out href={X}>@Palakonweb on X</Out>. For everything else, open an
        issue on <Out href={ISSUES}>GitHub</Out>. Issues are public, so please leave personal details out of them.
      </>,
      "If this policy changes, the new version will be on this page with a new date at the top.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[720px] px-6 pb-28 pt-[160px] md:px-0">
        <h1 className="text-balance text-[clamp(40px,7vw,72px)] leading-[1.02] tracking-[-0.03em]">Privacy Policy</h1>
        <p className="mt-6 text-[18px] leading-relaxed text-muted">
          What happens to your information when you use Backdrops, and where the ideas for the backgrounds come from.
        </p>
        <p className="mt-3 text-[15px] text-muted">Last updated {UPDATED}</p>
        <div className="mt-12">
          {SECTIONS.map(({ id, title, body }) => (
            <section key={id} id={id} className="scroll-mt-28 border-t-2 border-line py-8">
              <h2 className="text-[22px] font-medium tracking-[-0.01em]">{title}</h2>
              {body.map((text, i) => (
                <p key={i} className="mt-3 max-w-[66ch] text-[16px] leading-relaxed text-muted">
                  {text}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
