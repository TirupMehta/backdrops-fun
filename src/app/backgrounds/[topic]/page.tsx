import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Faqs from "@/components/ui/Faqs";
import PreviewClip from "@/components/ui/PreviewClip";
import SiteFooter from "@/components/ui/SiteFooter";
import SiteHeader from "@/components/ui/SiteHeader";
import TopicLinks from "@/components/ui/TopicLinks";
import { abs, altText, breadcrumbs, faqPage, itemList, JsonLd, pageMeta } from "@/lib/seo";
import { engineOf, topicItems, TOPICS } from "@/lib/topics";

type Props = { params: Promise<{ topic: string }> };

export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const t = TOPICS.find((x) => x.slug === topic);
  if (!t) notFound();
  return pageMeta({ title: t.title, description: t.description, path: `/backgrounds/${t.slug}` });
}

export default async function Page({ params }: Props) {
  const { topic } = await params;
  const t = TOPICS.find((x) => x.slug === topic);
  if (!t) notFound();
  const items = topicItems(t);
  const path = `/backgrounds/${t.slug}`;

  return (
    <>
    <SiteHeader />
    <main className="mx-auto max-w-[1680px] px-4 pb-28 pt-[140px] md:px-6">
      <JsonLd
        data={[
          { "@type": "CollectionPage", name: t.title, description: t.description, url: abs(path) },
          itemList(t.title, items),
          faqPage(t.faqs),
          breadcrumbs([["Backdrops", "/"], [t.name, path]]),
        ]}
      />
      <div className="mx-auto max-w-[760px]">
        <h1 className="text-balance text-[clamp(36px,6vw,64px)] leading-[1.04] tracking-[-0.03em]">{t.title}</h1>
        {t.intro.map((p) => (
          <p key={p} className="mt-6 text-[18px] leading-relaxed text-muted">
            {p}
          </p>
        ))}
      </div>

      <ul className="mt-14 grid gap-x-5 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        {items.map((b, i) => (
          <li key={b.slug} className="group relative">
            <div className="relative isolate aspect-video overflow-hidden rounded-[20px] bg-black">
              <PreviewClip slug={b.slug} alt={altText(b)} eager={i === 0} sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" />
            </div>
            <h2 className="mt-4 text-[18px] font-semibold tracking-[-0.01em]">
              <Link href={`/${b.slug}`} className="after:absolute after:inset-0">
                {b.name}
              </Link>
            </h2>
            <p className="mt-1 text-[15px] leading-relaxed text-muted">{b.description}</p>
            <p className="mt-2 font-mono text-[12px] text-muted">{engineOf(b)}</p>
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-24 max-w-[960px]">
        <div className="mt-20">
          <Faqs heading="Questions" items={t.faqs} />
        </div>
        <h2 className="mt-16 text-[28px] tracking-[-0.02em]">More backgrounds</h2>
        <TopicLinks except={t.slug} />
      </div>
    </main>
    <SiteFooter />
    </>
  );
}
