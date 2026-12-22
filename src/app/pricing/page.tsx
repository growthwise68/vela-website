import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { pricingCopy } from "@/lib/pricing";
import { getMobileApplication } from "@/lib/structured-data";
import { isFoundingCrewActive, FOUNDING_CLOSES, FOUNDING_CLOSES_SHORT } from "@/lib/foundingCrew";
import { FullBleed } from "@/components/FullBleed";
import { StoreBadges } from "@/components/ui/StoreBadges";

// Founding Crew closes 31 January 2027 — the plan card and copy below
// switch off on their own after that, so this needs to re-check the date
// at least daily rather than only on the next deploy.
export const revalidate = 3600;

const PRICING_URL = "https://velaforcrew.com/pricing";
const PRICING_IMAGE = { url: `${PRICING_URL}/opengraph-image`, width: 1200, height: 630 };

function pricingDescription(foundingActive: boolean) {
  return foundingActive
    ? `VÉLA Core is ${pricingCopy.monthly}/month or ${pricingCopy.annual}/year. Until ${FOUNDING_CLOSES}, Founding Crew is ${pricingCopy.foundingAnnual}/year, locked in for as long as you stay. Every plan starts with a 14-day free trial.`
    : `VÉLA Core is ${pricingCopy.monthly}/month or ${pricingCopy.annual}/year. Every plan starts with a 14-day free trial.`;
}

export async function generateMetadata(): Promise<Metadata> {
  const description = pricingDescription(isFoundingCrewActive());
  return {
    title: "Pricing and Free Trial",
    description,
    alternates: {
      canonical: PRICING_URL,
    },
    openGraph: {
      title: "Pricing and Free Trial — VÉLA",
      description,
      url: PRICING_URL,
      type: "website",
      siteName: "VÉLA for Crew",
      images: [PRICING_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: "Pricing and Free Trial — VÉLA",
      description,
      images: [PRICING_IMAGE],
    },
  };
}

type Plan = {
  id: string;
  label: string;
  tag?: string;
  price: string;
  strikePrice?: string;
  period: string;
  sub?: string;
  note?: string;
  pill: string;
  features: string[];
  cta: string;
  style: "outline" | "solid";
  order: string;
};

const plans: Plan[] = [
  {
    id: "monthly",
    label: "Core — Monthly",
    price: pricingCopy.monthly,
    period: "/ month",
    pill: "14 days free",
    features: [
      "Full roster integration",
      "Day-by-day sleep, light & caffeine guidance",
      "Insights, including full history",
      "Meal timing",
    ],
    cta: "Start free trial",
    style: "outline",
    order: "order-2 md:order-1",
  },
  {
    id: "founding",
    label: "Founding Crew — Annual",
    tag: `Founding rate · closes ${FOUNDING_CLOSES_SHORT}`,
    price: pricingCopy.foundingAnnual,
    strikePrice: pricingCopy.annual,
    period: "/ year",
    sub: `${pricingCopy.foundingMonthlyEquivalent}/month, billed yearly`,
    note: `Join by ${FOUNDING_CLOSES} to lock in ${pricingCopy.foundingAnnual}/year for as long as you stay subscribed.`,
    pill: "14 days free",
    features: [
      "Everything in Core Annual",
      `${pricingCopy.foundingSavingVsAnnual} (${pricingCopy.foundingDiscountVsAnnual}%) less than Core Annual, every year`,
      `${pricingCopy.foundingDiscountVsMonthly}% less than paying monthly`,
      "Founding member status",
    ],
    cta: "Claim the founding rate",
    style: "solid",
    order: "order-1 md:order-2",
  },
  {
    id: "annual",
    label: "Core — Annual",
    price: pricingCopy.annual,
    period: "/ year",
    sub: `${pricingCopy.annualMonthlyEquivalent}/month, billed yearly`,
    pill: "14 days free",
    features: [
      "Everything in Core Monthly",
      `Save ${pricingCopy.annualSavingVsMonthly} a year versus monthly (about ${pricingCopy.annualDiscountVsMonthly}%)`,
    ],
    cta: "Start free trial",
    style: "outline",
    order: "order-3 md:order-3",
  },
];

export default function PricingPage() {
  const foundingActive = isFoundingCrewActive();
  const activePlans = foundingActive ? plans : plans.filter((p) => p.id !== "founding");

  return (
    <div className="w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({ "@context": "https://schema.org", ...getMobileApplication(foundingActive) }),
        }}
      />

      {/* HEADER */}
      <FullBleed className="pt-16 md:pt-24 pb-10 md:pb-14">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <p className="font-mono text-xs md:text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-4">
            Pricing
          </p>
          <h1 className="font-display text-5xl md:text-6xl font-light text-ink mb-6 leading-tight border-b-2 border-gold pb-4">
            Pricing
          </h1>
          <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed max-w-2xl">
            {foundingActive
              ? "One plan, three ways to pay. "
              : "One plan, two ways to pay. "}
            Every VÉLA subscription includes full roster integration
            and personalised sleep, light, caffeine and meal guidance for your schedule.
          </p>
        </div>
      </FullBleed>

      {/* PLAN CARDS */}
      <FullBleed className="bg-cream pb-16 md:pb-24">
        <div className="max-w-6xl mx-auto px-6 md:px-8">
          <div
            className={`grid grid-cols-1 gap-5 md:gap-6 md:items-stretch ${
              foundingActive ? "md:grid-cols-3" : "md:grid-cols-2 max-w-3xl mx-auto"
            }`}
          >
            {activePlans.map((plan) => (
              <div key={plan.id} className={`${plan.order} h-full`}>
                <div
                  className={`h-full flex flex-col rounded-[18px] ${
                    plan.style === "solid"
                      ? "p-7 md:p-9 border-2 border-gold bg-night shadow-[0_12px_32px_rgba(26,37,64,0.35)]"
                      : "p-6 md:p-7 border border-warmLine bg-parchment/50"
                  }`}
                >
                  {plan.tag ? (
                    <span className="self-start mb-4 inline-block max-w-full whitespace-normal break-words rounded-full bg-gold px-2 xl:px-3 py-1 font-mono text-[10px] xl:text-xs uppercase tracking-[0.01em] xl:tracking-[0.04em] text-ink font-semibold">
                      {plan.tag}
                    </span>
                  ) : (
                    <div className="h-[22px] mb-4" aria-hidden="true" />
                  )}

                  <p
                    className={`font-mono text-xs uppercase tracking-[0.18em] ${
                      plan.style === "solid" ? "text-cream/60" : "text-inkFaint"
                    }`}
                  >
                    {plan.label}
                  </p>

                  <div className="mt-3 flex items-baseline gap-2 flex-wrap">
                    <span
                      className={`font-display font-light ${
                        plan.style === "solid"
                          ? "text-cream text-5xl md:text-6xl"
                          : "text-ink text-4xl md:text-5xl"
                      }`}
                    >
                      {plan.price}
                    </span>
                    {plan.strikePrice && (
                      <span
                        className={`font-display text-lg line-through ${
                          plan.style === "solid" ? "text-cream/40" : "text-inkFaint"
                        }`}
                      >
                        {plan.strikePrice}
                      </span>
                    )}
                    <span className={`font-sans text-sm ${plan.style === "solid" ? "text-cream/70" : "text-inkMid"}`}>
                      {plan.period}
                    </span>
                  </div>

                  {plan.sub && (
                    <p className={`mt-1 font-mono text-xs ${plan.style === "solid" ? "text-cream/60" : "text-inkFaint"}`}>
                      {plan.sub}
                    </p>
                  )}
                  {plan.note && (
                    <p className={`mt-2 font-sans text-xs ${plan.style === "solid" ? "text-cream/70" : "text-inkMid"}`}>
                      {plan.note}
                    </p>
                  )}

                  <span className="mt-4 self-start inline-block rounded-full border border-gold/50 px-3 py-1 font-mono text-[13px] uppercase tracking-[0.12em] text-gold">
                    {plan.pill}
                  </span>

                  <ul className="mt-6 space-y-2.5 flex-1">
                    {plan.features.map((f) => (
                      <li
                        key={f}
                        className={`flex gap-2 font-sans text-sm leading-snug ${
                          plan.style === "solid" ? "text-cream/80" : "text-inkMid"
                        }`}
                      >
                        <span className="text-gold flex-shrink-0">—</span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/subscribe"
                    className={`mt-8 inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-xl px-4 py-3 font-mono text-sm font-semibold uppercase tracking-[0.03em] transition-colors ${
                      plan.style === "solid"
                        ? "bg-gold text-ink hover:bg-yellow-600"
                        : "border-2 border-gold text-ink hover:bg-gold"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center">
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-inkFaint mb-4">
              Or get the app directly
            </p>
            <StoreBadges />
          </div>
        </div>
      </FullBleed>

      {/* GOOD TO KNOW */}
      <FullBleed className="bg-parchment py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <div className="not-prose rounded-[14px] border border-warmLine border-l-4 border-l-gold bg-cream/70 px-6 py-5">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-inkFaint mb-3">
              Good to know
            </p>
            <div className="space-y-3">
              <p className="font-sans text-sm text-inkMid leading-relaxed">
                All prices are in USD and are the same in every market. Depending on where you
                live, sales tax or VAT may be added at checkout &mdash; the exact total for your
                country is always shown before you pay, and nothing is charged until you confirm
                it.
              </p>
              <p className="font-sans text-sm text-inkMid leading-relaxed">
                Subscriptions renew automatically until cancelled. You can cancel at any time: if
                you subscribed through the App Store or Google Play, use your device&rsquo;s
                subscription settings; if you subscribed directly on this site, use the
                manage-subscription link in your purchase receipt, or{" "}
                <a className="text-gold underline decoration-gold/40" href="/support">
                  contact us
                </a>{" "}
                and we will cancel it for you. Cancelling stops future renewals.
              </p>
              <p className="font-sans text-sm text-inkMid leading-relaxed">
                VÉLA subscriptions are available through the App Store, Google Play, or directly
                at velaforcrew.com. Purchases made directly through this site are sold by
                Vela4Crew Inc., the seller and merchant of record, and processed securely by
                Stripe. Prices are in US dollars and are shown at checkout before you pay; the
                amount shown at checkout is the total you are charged.
              </p>
              <p className="font-sans text-sm text-inkMid leading-relaxed">
                Questions about pricing or billing? See our{" "}
                <a className="text-gold underline decoration-gold/40" href="/refund-policy">
                  refund policy
                </a>{" "}
                or contact us via the{" "}
                <a className="text-gold underline decoration-gold/40" href="/support">
                  support page
                </a>
                .
              </p>
            </div>
          </div>

          <p className="mt-6 font-sans text-xs text-inkFaint">
            Vela4Crew Inc., 131 Continental Dr, Suite 305, Newark, DE 19713, USA.
          </p>
        </div>
      </FullBleed>
    </div>
  );
}
