import type { Metadata } from "next";
import { Suspense } from "react";
import { FullBleed } from "@/components/FullBleed";
import { PayCheckoutClient } from "@/components/pay/PayCheckoutClient";
import { pricingCopy } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Phase One — VÉLA Core",
  description:
    "Phase one is open. Create your VÉLA login, start your two-week free trial, and download VÉLA.",
  alternates: {
    canonical: "https://velaforcrew.com/pay",
  },
  robots: { index: false, follow: false },
};

function PayCheckoutFallback() {
  return (
    <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
      Loading checkout…
    </div>
  );
}

export default function PayPage() {
  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-20 pb-8 md:pb-10">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-3">
            Phase one · Invite only
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
            Phase one is open.
          </h1>
          <div className="space-y-4">
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed">
              You backed VÉLA early, so you&apos;re getting first access at our Founders rate (
              {pricingCopy.foundingAnnual}/year vs. {pricingCopy.annual}). Start with 2 weeks free
              to see if it helps &mdash; zero charge until you decide to stay.
            </p>
            <div className="rounded-r-xl border-l-2 border-gold bg-parchment/70 px-4 py-3">
              <p className="font-sans text-base md:text-lg text-ink leading-relaxed">
                <strong className="font-semibold">VÉLA turns your roster into a personal plan</strong>{" "}
                for sleep, light, meal timing, and caffeine across every duty, layover, and day off
                &mdash; so you can show up sharp in the cabin, and get your life back on the ground.
              </p>
            </div>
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

          <div className="mt-6 rounded-2xl border border-warmLine bg-night px-5 py-4 text-cream">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-goldSoft">
                Founding Crew rate
              </p>
              <p className="font-mono text-xs text-cream/80">
                14-day free trial · Cancel anytime
              </p>
            </div>
            <p className="mt-1.5 font-sans text-sm text-cream leading-relaxed">
              <strong className="font-semibold text-goldSoft">
                {pricingCopy.foundingAnnual}/year
              </strong>{" "}
              <span className="line-through text-cream/50">{pricingCopy.annual}/year</span>{" "}
              <span className="text-cream/85">
                (save {pricingCopy.foundingSavingVsAnnual}/yr · locked in while subscribed), or{" "}
                {pricingCopy.monthly}/month.
              </span>
            </p>
            <p className="mt-1.5 font-sans text-xs text-cream/70">
              iPhone is live today — Android (Google Play) is not available yet, coming shortly.
            </p>
          </div>
        </div>
      </FullBleed>

      <FullBleed className="bg-cream pb-16 md:pb-24">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <Suspense fallback={<PayCheckoutFallback />}>
            <PayCheckoutClient />
          </Suspense>
        </div>
      </FullBleed>
    </div>
  );
}
