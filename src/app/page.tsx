import type { Metadata } from "next";
import HomePageClient from "./HomePageClient";

const SITE = "https://velaforcrew.com";

const DESCRIPTION =
  "VÉLA is the rest and recovery app for long-haul cabin crew and flight attendants. It reads your roster and plans your sleep, light, caffeine and meals across every duty, layover and day off. Built by crew, for crew.";
const SOCIAL_IMAGE = { url: `${SITE}/opengraph-image`, width: 1200, height: 630 };

export const metadata: Metadata = {
  title: "VÉLA — Rest & Recovery App for Long-Haul Cabin Crew",
  description: DESCRIPTION,
  alternates: {
    canonical: SITE,
  },
  openGraph: {
    title: "VÉLA — Rest & Recovery App for Long-Haul Cabin Crew",
    description: DESCRIPTION,
    url: SITE,
    type: "website",
    siteName: "VÉLA for Crew",
    images: [SOCIAL_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "VÉLA — Rest & Recovery App for Long-Haul Cabin Crew",
    description: DESCRIPTION,
    images: [SOCIAL_IMAGE],
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
