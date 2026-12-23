import type { Metadata } from "next";
import Faqs from "@/components/ui/Faqs";
import Gallery from "@/components/ui/Gallery";
import TopicLinks from "@/components/ui/TopicLinks";
import { BACKGROUNDS } from "@/lib/registry";
import { abs, AUTHOR, faqPage, itemList, JsonLd, pageMeta, SITE_NAME, SITE_URL, type Faq } from "@/lib/seo";

const COUNT = BACKGROUNDS.length;
const TITLE = "Free 3D & Animated Backgrounds for Websites";
const DESCRIPTION = `${COUNT} free 3D and animated backgrounds for websites. Copy the React, Three.js or WebGL code, grab the AI prompt, or download the video. No account.`;

export const metadata: Metadata = {
  ...pageMeta({ title: TITLE, description: DESCRIPTION, path: "/" }),
  title: { absolute: `${TITLE} | ${SITE_NAME}` },
};

const FAQS: Faq[] = [
  [
    "What is Backdrops?",
    `Backdrops is a free library of ${COUNT} animated and 3D backgrounds for websites, made by Palak Sharma (palakonweb). Every one comes with its React and TypeScript source, an AI prompt and an MP4 video.`,
  ],
  ["Are the backgrounds free for commercial use?", "Yes. They are released under the MIT licence, so you can use them in personal, client and commercial projects. You don't need an account."],
  [
    "How do I add one to my website?",
    "Open a background and press Code. Paste the files into your React project, then render the component inside a container with position: relative and overflow: hidden, with your content above it. If you don't use React, download the MP4 and play it in a muted, looping video element.",
  ],
  ["Are they made with Three.js?", "Some are. The grass scenes, Daisy Hollow, Lilac Dusk and Glow Petals use Three.js. Others are written directly in WebGL or Canvas 2D, so most need no extra packages. Each background's page says what it is built with."],
  ["What are the prompts for?", "Each prompt describes a scene's look, motion, colours and build. Paste it into an AI coding tool to make your own version."],
];

export default function Home() {
  // Only the metadata crosses to the client. The source itself is fetched
  // from /api/source/<slug> when someone actually reaches for it.
  return (
    <>
      <JsonLd
        data={[
          { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: abs("/"), description: DESCRIPTION, inLanguage: "en", publisher: { "@id": AUTHOR["@id"] } },
          AUTHOR,
          itemList(TITLE, BACKGROUNDS),
          faqPage(FAQS),
        ]}
      />
      <Gallery items={BACKGROUNDS.map(({ slug, name, family, description, videoOnly, previewOnly }) => ({ slug, name, family, description, videoOnly, previewOnly }))}>
        <section className="mx-auto max-w-[960px] px-6 pt-28">
          <h2 className="text-[28px] tracking-[-0.02em]">Find a background</h2>
          <TopicLinks />
          <div className="mt-28">
            <Faqs heading="Questions" items={FAQS} />
          </div>
        </section>
      </Gallery>
    </>
  );
}
