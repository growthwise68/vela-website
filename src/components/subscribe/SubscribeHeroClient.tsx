"use client";

import React from "react";
import { useReferralLane } from "@/components/referral/useReferralLane";

export function SubscribeTrialLead({
  foundingActive,
  foundingMonthlyEquivalent,
  foundingAnnual,
  annual,
}: {
  foundingActive: boolean;
  foundingMonthlyEquivalent: string;
  foundingAnnual: string;
  annual: string;
}) {
  const lane = useReferralLane("/subscribe");
  const days = lane.active ? 30 : 14;

  return (
    <p className="font-sans text-sm md:text-base font-medium text-inkMid leading-relaxed">
      {foundingActive ? (
        <>
          Start with {days} days free at our Founding Crew rate (
          {foundingMonthlyEquivalent}/month, billed yearly at {foundingAnnual}
          /yr vs. {annual}/yr) &mdash; zero charge until you decide to stay.
        </>
      ) : (
        <>
          Start with {days} days free &mdash; zero charge until you decide to
          stay.
        </>
      )}
    </p>
  );
}

export function SubscribeTrialSteps() {
  const lane = useReferralLane("/subscribe");
  const stepTwoLabel = lane.active
    ? "Start your 30-day free trial"
    : "Start your 2-week free trial";

  return (
    <ol className="mt-6 grid sm:grid-cols-3 gap-3">
      {[
        { step: "1", label: "Create your VÉLA login" },
        { step: "2", label: stepTwoLabel },
        { step: "3", label: "Download VÉLA & sign in" },
      ].map((item) => (
        <li
          key={item.step}
          className="flex items-center gap-3 rounded-xl border border-warmLine bg-parchment/60 px-3.5 py-2.5"
        >
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold font-mono text-xs font-semibold text-ink">
            {item.step}
          </span>
          <span className="font-sans text-xs font-medium text-ink">
            {item.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function SubscribeTrialHeadline() {
  const lane = useReferralLane("/subscribe");
  const days = lane.active ? 30 : 14;

  return (
    <p className="mt-2 font-display text-2xl md:text-3xl font-normal text-goldSoft leading-snug">
      {days} days free &mdash; $0 due today
    </p>
  );
}
