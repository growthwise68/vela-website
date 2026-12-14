import type { Metadata } from "next";
import HomePageClient from "./HomePageClient";

const SITE = "https://velaforcrew.com";

const DESCRIPTION =
  "VÉLA is the rest and recovery app for long-haul cabin crew and flight attendants. It reads your roster and plans your sleep, light, caffeine and meals across every duty, layover and day off. Built by crew, for crew.";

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
  },
  twitter: {
    card: "summary_large_image",
    title: "VÉLA — Rest & Recovery App for Long-Haul Cabin Crew",
    description: DESCRIPTION,
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
