import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackgroundStage from "@/components/ui/BackgroundStage";
import { BACKGROUNDS } from "@/lib/registry";

// A bare copy of /<slug>, so it stays out of search results.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export function generateStaticParams() {
  return BACKGROUNDS.map((b) => ({ slug: b.slug }));
}

/* Just the scene, filling the viewport. Used to record the gallery previews. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = BACKGROUNDS.find((b) => b.slug === slug);
  if (!meta) notFound();
  return (
    <main className="fixed inset-0 overflow-hidden" style={{ background: meta.bg ?? "#000" }}>
      <BackgroundStage meta={meta} />
    </main>
  );
}
