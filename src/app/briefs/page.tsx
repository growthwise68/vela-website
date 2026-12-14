import BriefsClient from "./BriefsClient";

const URL = "https://velaforcrew.com/briefs";
const TITLE = "Recovery Briefs";
const DESCRIPTION =
  "Short, practical guides for the exact moments this job tests you most. Free to download, no strings attached.";

const BRIEFS_IMAGE = { url: `${URL}/opengraph-image`, width: 1200, height: 630 };

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: URL,
  },
  openGraph: {
    title: `${TITLE} — VÉLA`,
    description: DESCRIPTION,
    url: URL,
    type: "website",
    siteName: "VÉLA for Crew",
    images: [BRIEFS_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} — VÉLA`,
    description: DESCRIPTION,
    images: [BRIEFS_IMAGE],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "VÉLA Recovery Briefs",
  description: DESCRIPTION,
  url: URL,
  mainEntity: {
    "@type": "ItemList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "How to Prepare for a 2am Wake-Up",
        url: "https://velaforcrew.com/briefs/2am-wake-up",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "How to Eat Across Time Zones",
        url: "https://velaforcrew.com/briefs/eating-across-time-zones",
      },
    ],
  },
};

export default function BriefsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BriefsClient />
    </>
  );
}
