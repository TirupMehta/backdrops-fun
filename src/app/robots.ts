import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

/* Open to every crawler, AI ones included. Pages that shouldn't be listed say
   noindex themselves, which only works if crawlers are allowed to read them. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: abs("/sitemap.xml") };
}
