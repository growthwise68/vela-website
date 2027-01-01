"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ATTRIBUTION_UPDATED_EVENT,
  captureAttributionFromLocation,
  readStoredAttribution,
  readStoredReferralPath,
  resolveReferralLaneTarget,
} from "@/lib/pay/attribution";
import type { PayAttribution } from "@/lib/pay/config";
import { StoreBadges } from "@/components/ui/StoreBadges";

export function PricingStarterCard() {
  const [storedLane, setStoredLane] = useState<{
    attribution: PayAttribution;
    referralPath?: string;
  }>({ attribution: {} });

  useEffect(() => {
    setStoredLane({
      attribution: captureAttributionFromLocation(),
      referralPath: readStoredReferralPath(),
    });
    const syncFromStorage = () => {
      setStoredLane({
        attribution: readStoredAttribution(),
        referralPath: readStoredReferralPath(),
      });
    };
    window.addEventListener(ATTRIBUTION_UPDATED_EVENT, syncFromStorage);
    return () =>
      window.removeEventListener(ATTRIBUTION_UPDATED_EVENT, syncFromStorage);
  }, []);

  const lane = resolveReferralLaneTarget("/pricing", storedLane);

  if (lane.active) {
    return (
      <div
        data-testid="pricing-referral-active-banner"
        className="rounded-[18px] border-2 border-gold bg-night p-6 md:p-7 text-cream mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6"
      >
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-goldSoft mb-2">
            30-day free trial active{lane.code ? ` · Code ${lane.code}` : ""}
          </p>
          <p className="font-display text-3xl md:text-4xl font-light text-cream leading-tight">
            30 days free — $0 due today
          </p>
          <p className="mt-2 font-sans text-sm text-cream/80 leading-relaxed">
            Your invite unlocks a full 30-day free trial of VÉLA Core (an extra 2 weeks on top of
            our standard 14-day trial). Review the plans below, then return to claim your 30 days
            free.
          </p>
        </div>
        <Link
          href={lane.href}
          className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-gold px-6 py-3 font-mono text-sm font-semibold uppercase tracking-[0.04em] text-ink hover:bg-yellow-600 transition-colors"
        >
          Claim 30 days free
        </Link>
      </div>
    );
  }

  return (
    <div
      id="download"
      data-testid="pricing-free-starter-card"
      className="rounded-[18px] border border-warmLine bg-parchment/60 p-6 md:p-8 mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-6"
    >
      <div className="max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint">
          Free — 1 Full Trip
        </p>
        <div className="mt-2 flex items-center gap-3 flex-wrap">
          <span className="font-display text-4xl md:text-5xl font-light text-ink">$0</span>
          <span className="inline-block rounded-full border border-gold/50 px-3 py-1 font-mono text-[13px] uppercase tracking-[0.12em] text-gold">
            No card needed
          </span>
        </div>
        <p className="mt-3 font-sans text-sm text-inkMid leading-relaxed">
          Download VÉLA free on iPhone or Android and try it on your next rotation — sync your
          calendar in one tap or enter a flight number for your full sleep, light, caffeine and
          meal plan. Upgrade to VÉLA Core below whenever you&apos;re ready for your full monthly
          roster.
        </p>
      </div>
      <StoreBadges className="md:shrink-0" />
    </div>
  );
}
