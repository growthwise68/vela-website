import type { Metadata } from "next";
import { FullBleed } from "@/components/FullBleed";
import { PartnerAdminClient } from "@/components/partner/PartnerAdminClient";

export const metadata: Metadata = {
  title: "Creator Partner Admin — VÉLA",
  robots: { index: false, follow: false },
};

export default function PartnerAdminPage() {
  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-16 pb-16 md:pb-24 bg-cream">
        <div className="max-w-4xl mx-auto px-6 md:px-8 space-y-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-2">
              Internal
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-light text-ink border-b-2 border-gold pb-3">
              Creator Partner Admin
            </h1>
            <p className="mt-3 font-sans text-sm md:text-base text-inkMid leading-relaxed">
              Add a signed creator to generate their one-time setup link, or pause and reactivate
              existing partners.
            </p>
          </div>

          <PartnerAdminClient />
        </div>
      </FullBleed>
    </div>
  );
}
