import type { Metadata } from "next";

const SURVEY_URL = "https://velaforcrew.com/survey";
const SURVEY_DESCRIPTION =
  "A 3-minute anonymous survey for long-haul cabin crew about sleep, fatigue and rosters. Your answers shape how VÉLA keeps improving.";
const DEFAULT_IMAGE = { url: "https://velaforcrew.com/opengraph-image", width: 1200, height: 630 };

export const metadata: Metadata = {
  title: "Crew Body Clock Survey",
  description: SURVEY_DESCRIPTION,
  alternates: { canonical: SURVEY_URL },
  openGraph: {
    title: "Crew Body Clock Survey — VÉLA",
    description: SURVEY_DESCRIPTION,
    url: SURVEY_URL,
    type: "website",
    siteName: "VÉLA for Crew",
    images: [DEFAULT_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Crew Body Clock Survey — VÉLA",
    description: SURVEY_DESCRIPTION,
    images: [DEFAULT_IMAGE],
  },
};

export default function SurveyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
