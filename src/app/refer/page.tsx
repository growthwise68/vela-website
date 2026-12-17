import type { Metadata } from "next";
import { FullBleed } from "@/components/FullBleed";
import { ReferCardClient } from "@/components/referral/ReferCardClient";

export const metadata: Metadata = {
  title: "Refer Your Crew — VÉLA",
  description:
    "Share your personal VÉLA Crew Invite QR code or 6-character code. Friends get 30 days free; you earn 1 free month when they subscribe.",
  robots: { index: false, follow: false },
};

export default function ReferPage() {
  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-20 pb-16 md:pb-24 bg-cream">
        <div className="max-w-2xl mx-auto px-6 md:px-8 space-y-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-3">
              Crew Referral Program
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
              Your VÉLA Crew Invite.
            </h1>
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed">
              Save your QR code to Photos or Apple/Google Wallet for offline sharing in the galley.
              Crewmates who join with your code get a 30-day free trial, and you earn 1 free month
              once they stay subscribed.
            </p>
          </div>

          <ReferCardClient />
        </div>
      </FullBleed>
    </div>
  );
}
