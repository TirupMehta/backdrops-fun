import type { Metadata } from "next";
import { FAMILY_LABEL, type BackgroundMeta } from "@/lib/registry";

/**
 * The public address, used for canonical links, the sitemap and share images.
 * Running your own copy? Set SITE_URL to your address.
 */
export const SITE_URL = (process.env.SITE_URL || "https://backdrops.fun").replace(/\/+$/, "");

export const SITE_NAME = "Backdrops";
export const abs = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

/** Every page spells out its own share tags: a child's `openGraph` replaces its parent's whole. */
export function pageMeta({
  title,
  description,
  path,
  image = { url: "/og.jpg?v=2", width: 1200, height: 630, alt: "Backdrops: free animated 3D backgrounds for websites" },
}: {
  title: string;
  description: string;
  path: string;
  image?: { url: string; width: number; height: number; alt: string };
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type: "website", locale: "en_US", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** The start of a text, ended at a natural break. Search results cut descriptions off at about 155 characters. */
export function shorten(text: string, most: number) {
  if (text.length <= most) return text;
  const start = text.slice(0, most - 1);
  const sentence = start.lastIndexOf(". ");
  if (sentence > most / 2) return start.slice(0, sentence + 1);
  const pause = start.lastIndexOf(", ");
  return `${start.slice(0, pause > most / 2 ? pause : start.lastIndexOf(" "))}…`;
}

export const previewImage = (b: BackgroundMeta) => ({
  url: `/previews/${b.slug}.jpg`,
  width: 960,
  height: 540,
  alt: altText(b),
});

export const altText = (b: BackgroundMeta) => `${b.name}, a free animated ${FAMILY_LABEL[b.family]} background: ${b.description}`;

/** Structured data. `<` is escaped so no string can close the script tag. */
export function JsonLd({ data }: { data: Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": data }).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export const AUTHOR = { "@type": "Person", "@id": `${SITE_URL}/#author`, name: "Palak Sharma", alternateName: "palakonweb", url: "https://github.com/palakonweb" };

export const breadcrumbs = (trail: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
});

export const itemList = (name: string, items: BackgroundMeta[]) => ({
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((b, i) => ({ "@type": "ListItem", position: i + 1, name: b.name, url: abs(`/${b.slug}`) })),
});

export type Faq = [question: string, answer: string];

export const faqPage = (faqs: Faq[]) => ({
  "@type": "FAQPage",
  mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});
