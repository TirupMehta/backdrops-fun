import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { IBM_Plex_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";
import CommandPalette from "@/components/ui/CommandPalette";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: "Free 3D & Animated Backgrounds for Websites | Backdrops", template: `%s | ${SITE_NAME}` },
  description: "Free animated 3D backgrounds for websites, with React code, AI prompts and video.",
  authors: [{ name: "Palak Sharma", url: "https://github.com/palakonweb" }],
  creator: "Palak Sharma",
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-video-preview": -1, "max-snippet": -1 } },
  // From Search Console and Bing Webmaster Tools. Left out of the page while unset.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${sans.variable} ${mono.variable}`}>
      <body className="antialiased">
        {children}
        <CommandPalette />
        {/* Page views, without cookies. Its script only exists on Vercel, so copies hosted elsewhere leave it out. */}
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
