import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Real per-page last-modified dates, not build time. Bump a path's date here
// when its visible content meaningfully changes — not for every unrelated
// deploy, which is what `lastModified: new Date()` used to do (and which
// told crawlers every page changed on every single build).
const lastModified: Record<string, string> = {
  "/": "2026-12-14",
  "/briefs": "2026-10-03",
  "/briefs/2am-wake-up": "2026-10-06",
  "/briefs/eating-across-time-zones": "2026-12-04",
  "/how-vela-works": "2026-12-14",
  "/research/crew-fatigue-survey-2026": "2026-12-07",
  "/pricing": "2026-12-11",
  "/survey": "2026-12-14",
  "/privacy": "2026-12-11",
  "/terms": "2026-10-16",
  "/support": "2026-12-04",
  "/refund-policy": "2026-12-10",
};

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.entries(lastModified).map(([path, date]) => ({
    url: `${SITE_URL}${path}`,
    lastModified: date,
  }));
}
