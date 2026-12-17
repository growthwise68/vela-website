import type { Metadata } from "next";
import { Suspense } from "react";
import { FullBleed } from "@/components/FullBleed";
import { PayCheckoutClient } from "@/components/pay/PayCheckoutClient";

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
      <FullBleed className="pt-8 md:pt-14 pb-5 md:pb-6">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-2">
            PHASE ONE · FOUNDING CREW
          </p>
          <h1 className="font-display text-3xl md:text-5xl font-light text-ink mb-3 leading-tight border-b-2 border-gold pb-3">
            Stop losing your days off to your roster.
          </h1>
          <p className="font-sans text-sm md:text-base text-inkMid leading-relaxed">
            Show up sharp on the jumpseat — and actually have energy for your life when you land.{" "}
            <strong className="font-semibold text-ink">Try Véla free for 14 days</strong> ($0 due today), then lock in our Founding Crew rate ($99.99/yr, save $50/yr) or $14.99/mo. Cancel anytime.
          </p>
          <p className="mt-2 font-mono text-xs text-inkMid">
            iPhone (App Store) &amp; Android (Google Play)
          </p>
        </div>
      </FullBleed>

      <FullBleed className="bg-cream pb-16 md:pb-24">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <Suspense fallback={<PayCheckoutFallback />}>
            <PayCheckoutClient showReferralCodeInput={true} />
          </Suspense>

          <div className="mt-6 rounded-xl border border-warmLine bg-parchment/60 px-4 py-3 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-gold font-semibold mb-1">
              How it works
            </p>
            <p className="font-sans text-xs text-inkMid leading-relaxed">
              1. Create your Véla login · 2. Start your 14-day free trial ($0 today) · 3. Download Véla &amp; sign in
            </p>
          </div>
        </div>
      </FullBleed>
    </div>
  );
}
