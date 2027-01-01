"use client";

import React from "react";
import Link from "next/link";
import { useReferralLane } from "@/components/referral/useReferralLane";

export type PricingPlanCardData = {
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

export function PricingCorePlans({
  plans,
  foundingActive,
}: {
  plans: PricingPlanCardData[];
  foundingActive: boolean;
}) {
  const lane = useReferralLane("/pricing");
  const trialPill = lane.active ? "30 days free" : undefined;

  return (
    <div
      className={`grid grid-cols-1 gap-5 md:gap-6 md:items-stretch ${
        foundingActive ? "md:grid-cols-3" : "md:grid-cols-2 max-w-3xl mx-auto"
      }`}
    >
      {plans.map((plan) => (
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
              <span
                className={`font-sans text-sm ${
                  plan.style === "solid" ? "text-cream/70" : "text-inkMid"
                }`}
              >
                {plan.period}
              </span>
            </div>

            {plan.sub && (
              <p
                className={`mt-1 font-mono text-xs ${
                  plan.style === "solid" ? "text-cream/60" : "text-inkFaint"
                }`}
              >
                {plan.sub}
              </p>
            )}
            {plan.note && (
              <p
                className={`mt-2 font-sans text-xs ${
                  plan.style === "solid" ? "text-cream/70" : "text-inkMid"
                }`}
              >
                {plan.note}
              </p>
            )}

            <span
              data-testid={`pricing-plan-pill-${plan.id}`}
              className="mt-4 self-start inline-block rounded-full border border-gold/50 px-3 py-1 font-mono text-[13px] uppercase tracking-[0.12em] text-gold"
            >
              {trialPill ?? plan.pill}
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
  );
}
