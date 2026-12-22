import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader from "@/components/ui/SiteHeader";
import { SPONSOR_PRICE } from "@/lib/registry";
import { pageMeta } from "@/lib/seo";
import { SPONSORS, SPONSOR_CHECKOUT, SPONSOR_SLOTS } from "@/lib/sponsors";

const LEFT = Math.max(0, SPONSOR_SLOTS - SPONSORS.length);

export const metadata: Metadata = pageMeta({
  title: "Sponsor",
  description: `Sponsor Backdrops, a free library of animated backgrounds. One payment of $${SPONSOR_PRICE} puts your product in front of web designers and developers.`,
  path: "/sponsor",
});

const PERKS = [
  ["Home page row", "A card in the sponsors row, right below the library."],
  ["Corner card", "The first sponsor also gets the card in the corner of the home page."],
  ["Yours for good", "One payment keeps your slot for as long as the site is up. No renewals."],
];

/** Dodo stores every metadata_ field with the payment, so the card's details arrive with the money. */
const FIELDS = [
  { label: "Product name", name: "metadata_product", type: "text", maxLength: 40, placeholder: "Acme" },
  { label: "Website", name: "metadata_website", type: "url", maxLength: 200, placeholder: "https://acme.com" },
  { label: "One short line", name: "metadata_blurb", type: "text", maxLength: 90, placeholder: "What it does, in a sentence.", wide: true },
];

export default function SponsorPage() {
  return (
    <>
      <SiteHeader active="sponsor" />
      <main className="mx-auto max-w-[720px] px-6 pb-28 pt-[160px] md:px-0">
        <h1 className="text-balance text-[clamp(40px,7vw,72px)] leading-[1.02] tracking-[-0.03em]">
          Put your product in front of builders.
        </h1>
        <p className="mt-8 font-mono text-[16px] leading-[1.84] text-muted">
          backdrops is free and open source, visited by people who design and build for the web. {SPONSOR_SLOTS} slots,
          ${SPONSOR_PRICE} each, paid once. {LEFT} left.
        </p>
        <dl className="mt-10 font-mono text-[14px]">
          {PERKS.map(([t, d]) => (
            <div key={t} className="grid gap-2 border-t-2 border-line px-0.5 py-5 sm:grid-cols-[200px_1fr]">
              <dt className="font-medium">{t}</dt>
              <dd className="leading-[1.7] text-muted">{d}</dd>
            </div>
          ))}
        </dl>
        {LEFT > 0 ? (
          <form action={SPONSOR_CHECKOUT} method="get" target="_blank" className="mt-6 border-t-2 border-line pt-8">
            <h2 className="text-[22px] font-[450]">What goes on your card</h2>
            <input type="hidden" name="quantity" value="1" />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {FIELDS.map(({ label, wide, ...field }) => (
                <label key={field.name} className={`grid gap-2 text-[15px] ${wide ? "sm:col-span-2" : ""}`}>
                  {label}
                  <input
                    required
                    autoComplete="off"
                    className="h-12 w-full rounded-2xl border-2 border-line bg-transparent px-4 text-[16px] outline-none placeholder:text-muted focus-visible:border-fg"
                    {...field}
                  />
                </label>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="submit" className="btn chrome">
                Sponsor for ${SPONSOR_PRICE}
              </button>
              <Link href="/" className="btn btn-quiet">
                Back to library
              </Link>
            </div>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">
              You pay on Dodo Payments&apos; secure checkout. Your card goes up within a day or two.
            </p>
          </form>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <p className="self-center text-[16px]">All slots are taken right now.</p>
            <Link href="/" className="btn btn-quiet">
              Back to library
            </Link>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
