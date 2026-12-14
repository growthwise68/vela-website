import type { Metadata } from "next";
import Link from "next/link";
import { FullBleed } from "@/components/FullBleed";
import { StoreBadges } from "@/components/ui/StoreBadges";
import { APP_STORE_URL } from "@/lib/storeLinks";

const URL = "https://velaforcrew.com/guides/best-apps-for-cabin-crew";
const TITLE = "The Best Apps for Cabin Crew and Flight Attendants (2026)";
const DESCRIPTION =
  "Cabin crew and flight attendants compare the real apps worth having for rosters, rest and recovery, layovers and crew discounts, community and interview prep — including VÉLA, the one we make.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: `${TITLE} — VÉLA`,
    description: DESCRIPTION,
    url: URL,
    type: "article",
  },
};

type App = {
  name: string;
  description: string;
  href?: string;
  isPlaceholder?: boolean;
};

type Category = {
  id: string;
  title: string;
  bg: "cream" | "parchment";
  apps: App[];
};

// Real, non-placeholder apps feed the ItemList JSON-LD below — filling in a
// placeholder (name, description, href, isPlaceholder: false) picks it up
// there automatically, no separate edit needed.
const categories: Category[] = [
  {
    id: "roster-scheduling",
    title: "Roster and scheduling",
    bg: "cream",
    apps: [
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
    ],
  },
  {
    id: "rest-recovery",
    title: "Rest and recovery",
    bg: "parchment",
    apps: [
      {
        name: "VÉLA",
        description:
          "Reads your roster and plans your sleep, light, caffeine and meals around every duty, layover and day off. Built by cabin crew, for cabin crew. Free 14-day trial on iPhone and Android.",
        href: APP_STORE_URL,
      },
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
    ],
  },
  {
    id: "layovers-discounts",
    title: "Layovers and crew discounts",
    bg: "cream",
    apps: [
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
    ],
  },
  {
    id: "community",
    title: "Community",
    bg: "parchment",
    apps: [
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
    ],
  },
  {
    id: "careers-interview-prep",
    title: "Careers and interview prep",
    bg: "cream",
    apps: [
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
      { name: "[APP NAME]", description: "[one-line description]", isPlaceholder: true },
    ],
  },
];

const realApps = categories.flatMap((c) => c.apps.filter((a) => !a.isPlaceholder));

const itemListJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: TITLE,
  itemListElement: realApps.map((app, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: app.name,
    url: app.href,
    description: app.description,
  })),
};

const articleJsonLd = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: TITLE,
  description: DESCRIPTION,
  url: URL,
  datePublished: "2026-12-14",
  author: { "@type": "Organization", name: "VÉLA", url: "https://velaforcrew.com" },
  publisher: { "@type": "Organization", name: "VÉLA", url: "https://velaforcrew.com" },
};

export default function BestAppsForCabinCrewPage() {
  return (
    <div className="w-full">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />

      {/* HEADER */}
      <FullBleed className="pt-16 md:pt-24 pb-10 md:pb-12 bg-cream">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <p className="font-mono text-xs md:text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-4">
            VÉLA Guides
          </p>
          <h1 className="font-display text-4xl md:text-6xl font-light text-ink mb-6 leading-tight border-b-2 border-gold pb-4">
            {TITLE}
          </h1>
          <p className="font-sans text-sm italic text-inkFaint mb-6">
            We make VÉLA, one of the apps below. Here&rsquo;s what else crew actually use.
          </p>
          <p className="font-sans text-base leading-relaxed text-inkMid">
            Cabin crew usually end up with a handful of apps on their phone just to manage the job:
            one for the roster, one for rest and recovery, one for layovers and crew discounts, one
            for talking to other crew, and one for careers and interview prep. Here&rsquo;s what&rsquo;s
            worth having in each category — including VÉLA, which we make.
          </p>
        </div>
      </FullBleed>

      {/* CATEGORIES */}
      {categories.map((cat) => (
        <FullBleed key={cat.id} className={`${cat.bg === "cream" ? "bg-cream" : "bg-parchment"} py-14 md:py-20`}>
          <div className="max-w-3xl mx-auto px-6 md:px-8">
            <div className="prose-vela">
              <h2>{cat.title}</h2>
            </div>
            <div className="space-y-4 mt-6">
              {cat.apps.map((app) => (
                <div
                  key={`${cat.id}-${app.name}`}
                  className={
                    app.isPlaceholder
                      ? "rounded-[14px] border-2 border-dashed border-warmLine bg-cream/40 px-6 py-5"
                      : "rounded-[14px] border border-warmLine bg-white/70 px-6 py-5"
                  }
                >
                  <p
                    className={
                      app.isPlaceholder
                        ? "font-display text-xl text-inkFaint mb-1"
                        : "font-display text-xl text-ink mb-1"
                    }
                  >
                    {app.href ? (
                      <a
                        href={app.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-gold transition-colors"
                      >
                        {app.name} &#8599;
                      </a>
                    ) : (
                      app.name
                    )}
                  </p>
                  <p className="font-sans text-sm leading-relaxed text-inkMid">{app.description}</p>
                </div>
              ))}
            </div>
          </div>
        </FullBleed>
      ))}

      {/* CLOSING — navy, for site-wide rhythm */}
      <FullBleed className="bg-night py-20 md:py-28">
        <div className="max-w-3xl mx-auto px-6 md:px-8 text-center">
          <p className="font-display text-3xl md:text-5xl font-light text-cream leading-tight mb-8">
            One of these is ours.
            <br />
            The rest, we just use too.
          </p>
          <p className="font-sans text-base md:text-lg text-cream/80 leading-relaxed max-w-2xl mx-auto mb-10 text-left">
            VÉLA is the rest and recovery app above — built by cabin crew, for cabin crew, so your
            sleep, light, caffeine and meals follow your actual roster. Every plan starts with a
            14-day free trial.
          </p>
          <div className="flex flex-wrap gap-4 items-center justify-center mb-10">
            <Link
              href="/subscribe"
              className="inline-block px-8 py-4 bg-gold text-ink font-semibold rounded-xl text-base hover:bg-yellow-600 transition-all hover:scale-105"
            >
              Subscribe Now
            </Link>
          </div>
          <div className="flex justify-center">
            <StoreBadges />
          </div>
        </div>
      </FullBleed>

      {/* FOOTER NAV */}
      <FullBleed className="bg-cream py-10">
        <div className="max-w-3xl mx-auto px-6 md:px-8 pt-6 border-t border-warmLine">
          <Link
            href="/briefs"
            className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint hover:text-gold transition-colors"
          >
            &larr; Recovery Briefs
          </Link>
        </div>
      </FullBleed>
    </div>
  );
}
