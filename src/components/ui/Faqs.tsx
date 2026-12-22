import type { Faq } from "@/lib/seo";

/**
 * Heading on the left, questions on the right, one open at a time.
 * Native disclosure elements: they work without JavaScript, and find-in-page
 * and search engines can still read the closed answers.
 */
export default function Faqs({ heading, items }: { heading: string; items: Faq[] }) {
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_2fr] md:gap-16">
      <h2 className="text-[32px] leading-[1.05] tracking-[-0.03em] md:sticky md:top-28 md:self-start md:text-[44px]">{heading}</h2>
      <div className="border-b border-line">
        {items.map(([q, a], i) => (
          <details key={q} name="faq" open={i === 0} className="faq border-t border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[18px] tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
              <h3>{q}</h3>
              <span aria-hidden="true" className="faq-sign" />
            </summary>
            <p className="max-w-[56ch] pb-7 pr-14 text-[16px] leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
