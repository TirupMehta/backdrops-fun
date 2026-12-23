import type { MetadataRoute } from "next";
import { BACKGROUNDS } from "@/lib/registry";
import { abs } from "@/lib/seo";
import { TOPICS } from "@/lib/topics";

/* No lastModified: we don't track it, and search engines stop trusting dates that are made up. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: abs("/") },
    ...TOPICS.map((t) => ({ url: abs(`/backgrounds/${t.slug}`) })),
    ...BACKGROUNDS.map((b) => ({ url: abs(`/${b.slug}`), images: [abs(`/previews/${b.slug}.jpg`)] })),
    { url: abs("/pricing") },
    { url: abs("/sponsor") },
    { url: abs("/privacy") },
  ];
}
