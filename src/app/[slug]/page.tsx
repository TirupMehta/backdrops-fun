import { notFound } from "next/navigation";
import type { Metadata } from "next";
import FullView from "@/components/ui/FullView";
import { buildPrompt } from "@/content/prompts";
import { BACKGROUNDS, FAMILY_LABEL } from "@/lib/registry";
import { abs, AUTHOR, breadcrumbs, JsonLd, pageMeta, previewImage, shorten } from "@/lib/seo";
import { engineOf, packagesOf, topicsOf } from "@/lib/topics";

export function generateStaticParams() {
  return BACKGROUNDS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const meta = BACKGROUNDS.find((b) => b.slug === slug);
  if (!meta) notFound();
  const gets = meta.previewOnly ? "Watch it live." : meta.videoOnly ? "Free prompt and video." : "Free React code, prompt and video.";
  return pageMeta({
    title: `${meta.name}: Free Animated ${FAMILY_LABEL[meta.family]} Background`,
    description: `${shorten(meta.description, 154 - gets.length)} ${gets}`,
    path: `/${meta.slug}`,
    image: previewImage(meta),
  });
}

const named = ({ slug, name }: { slug: string; name: string }) => ({ slug, name });

/* The whole page is one background, picked by the slug, and an unknown slug has to get a real 404 before
   anything streams. So the slug is read first, not behind a <Suspense> boundary, and the route opts out of
   Next's instant-navigation check, which would otherwise flag that read in development. */
export const instant = false;

/* Every background is prerendered. Anything else is answered before the page streams, so it gets a real 404. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = BACKGROUNDS.findIndex((b) => b.slug === slug);
  if (i === -1) notFound();

  const n = BACKGROUNDS.length;
  const meta = BACKGROUNDS[i];
  const engine = engineOf(meta);
  const topics = topicsOf(meta);
  return (
    <>
    <JsonLd
      data={[
        {
          "@type": meta.videoOnly || meta.previewOnly ? "CreativeWork" : "SoftwareSourceCode",
          name: meta.name,
          description: meta.description,
          url: abs(`/${meta.slug}`),
          image: abs(`/previews/${meta.slug}.jpg`),
          author: AUTHOR,
          genre: FAMILY_LABEL[meta.family],
          isAccessibleForFree: true,
          ...(meta.previewOnly ? {} : { license: "https://opensource.org/license/mit" }),
          ...(meta.videoOnly || meta.previewOnly ? {} : { programmingLanguage: "TypeScript", runtimePlatform: `React, ${engine}` }),
        },
        breadcrumbs([
          ["Backdrops", "/"],
          ...(topics[0] ? [[topics[0].name, `/backgrounds/${topics[0].slug}`] as [string, string]] : []),
          [meta.name, `/${meta.slug}`],
        ]),
      ]}
    />
    <FullView
      meta={meta}
      engine={engine}
      packages={packagesOf(meta)}
      topics={topics.map(({ slug, name }) => ({ slug, name }))}
      promptText={meta.previewOnly ? null : buildPrompt(meta)}
      neighbours={{ prev: named(BACKGROUNDS[(i - 1 + n) % n]), next: named(BACKGROUNDS[(i + 1) % n]) }}
      backdrop={Array.from({ length: 9 }, (_, k) => BACKGROUNDS[(i + 1 + k) % n].slug)}
    />
    </>
  );
}
