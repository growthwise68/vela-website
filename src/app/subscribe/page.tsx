import type { Metadata } from "next";
import { Suspense } from "react";
import { FullBleed } from "@/components/FullBleed";
import { PayCheckoutClient } from "@/components/pay/PayCheckoutClient";
import { pricingCopy } from "@/lib/pricing";
import { isFoundingCrewActive, FOUNDING_CLOSES } from "@/lib/foundingCrew";

// Founding Crew closes 31 January 2027 — the hero copy and rate box below
// switch off on their own after that, so this needs to re-check the date
// at least daily rather than only on the next deploy.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Subscribe — VÉLA Core",
  description:
    "Create your VÉLA login, start your two-week free trial, and download VÉLA.",
  alternates: {
    canonical: "https://velaforcrew.com/subscribe",
  },
  robots: { index: false, follow: false },
};

function SubscribeCheckoutFallback() {
  return (
    <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
      Loading checkout…
    </div>
  );
}

export default function SubscribePage() {
  const foundingActive = isFoundingCrewActive();

  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-20 pb-8 md:pb-10">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-3">
            {foundingActive ? `Founding Crew rate closes ${FOUNDING_CLOSES}` : "Start your free trial"}
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
            Your roster, planned around your body clock.
          </h1>
          <div className="space-y-4">
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed">
              Cabin crew rosters are brutal. Early starts, late finishes, no regular routine, and
              time-zone changes all pull your body clock out of sync &mdash; leaving you guessing
              when to sleep and eat, how to use a layover, and how to recover on your days off.
            </p>
            <div className="rounded-r-xl border-l-2 border-gold bg-parchment/70 px-4 py-3">
              <p className="font-sans text-base md:text-lg text-ink leading-relaxed">
                <strong className="font-semibold">VÉLA turns your roster into a personal plan</strong>{" "}
                for sleep, light, meal timing, and caffeine across every duty, layover, and day off
                &mdash; so you can show up sharp in the cabin, and get your life back on the ground.
              </p>
            </div>
            <p className="font-sans text-sm md:text-base font-medium text-inkMid leading-relaxed">
              {foundingActive ? (
                <>
                  Start with 14 days free at our Founding Crew rate (
                  {pricingCopy.foundingMonthlyEquivalent}/month, billed yearly at{" "}
                  {pricingCopy.foundingAnnual}/yr vs. {pricingCopy.annual}/yr) &mdash; zero charge
                  until you decide to stay.
                </>
              ) : (
                <>Start with 14 days free &mdash; zero charge until you decide to stay.</>
              )}
            </p>
          </div>

          <ol className="mt-6 grid sm:grid-cols-3 gap-3">
            {[
              { step: "1", label: "Create your VÉLA login" },
              { step: "2", label: "Start your 2-week free trial" },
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

          <div className="mt-6 rounded-2xl border border-warmLine bg-night px-5 py-5 text-cream">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-goldSoft">
                {foundingActive ? "Founding Crew rate" : "VÉLA Core"}
              </p>
              <p className="font-mono text-xs text-cream/80">Cancel anytime</p>
            </div>
            <p className="mt-2 font-display text-2xl md:text-3xl font-normal text-goldSoft leading-snug">
              14 days free &mdash; $0 due today
            </p>
            {foundingActive ? (
              <p className="mt-2 font-sans text-sm text-cream/80 leading-relaxed">
                Then{" "}
                <strong className="font-semibold text-cream">
                  {pricingCopy.foundingMonthlyEquivalent}/month
                </strong>{" "}
                (billed yearly at {pricingCopy.foundingAnnual}/yr vs.{" "}
                <span className="line-through text-cream/45">{pricingCopy.annual}/yr</span>{" "}
                &middot; locked in while subscribed), or {pricingCopy.monthly}/month.
              </p>
            ) : (
              <p className="mt-2 font-sans text-sm text-cream/80 leading-relaxed">
                Then{" "}
                <strong className="font-semibold text-cream">{pricingCopy.annual}/year</strong> or{" "}
                {pricingCopy.monthly}/month.
              </p>
            )}
            <p className="mt-1.5 font-sans text-xs text-cream/65">
              Available now on iPhone (App Store) and Android (Google Play).
            </p>
          </div>
        </div>
      </FullBleed>

      <FullBleed className="bg-cream pb-16 md:pb-24">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <Suspense fallback={<SubscribeCheckoutFallback />}>
            <PayCheckoutClient showReferralCodeInput={true} />
          </Suspense>
        </div>
      </FullBleed>
    </div>
  );
}
