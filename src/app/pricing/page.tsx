import React from "react";
import type { Metadata } from "next";
import { pricingCopy } from "@/lib/pricing";
import { getMobileApplication } from "@/lib/structured-data";
import { isFoundingCrewActive, FOUNDING_CLOSES, FOUNDING_CLOSES_SHORT } from "@/lib/foundingCrew";
import { FullBleed } from "@/components/FullBleed";
import { PricingStarterCard } from "@/components/pricing/PricingStarterCard";
import {
  PricingCorePlans,
  type PricingPlanCardData,
} from "@/components/pricing/PricingCorePlans";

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

type Plan = PricingPlanCardData;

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
          <PricingStarterCard />
          <PricingCorePlans plans={activePlans} foundingActive={foundingActive} />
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
