import type { Metadata } from "next";
import { Suspense } from "react";
import { FullBleed } from "@/components/FullBleed";
import { JoinReferralClient } from "@/components/referral/JoinReferralClient";
import { normalizeReferralCode } from "@/lib/referral/code";

export const metadata: Metadata = {
  title: "30-Day Crew Trial — VÉLA",
  description:
    "Your crewmate shared VÉLA with you. Start with a 30-day free trial built around your long-haul roster.",
  robots: { index: false, follow: false },
};

type JoinPageProps = {
  params: Promise<{ code: string }>;
};

export default async function JoinReferralPage({ params }: JoinPageProps) {
  const { code: rawCode } = await params;
  const code = normalizeReferralCode(rawCode);
  const vslUrl = process.env.NEXT_PUBLIC_REFERRAL_VSL_URL?.trim() || undefined;

  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-20 pb-16 md:pb-24 bg-cream">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <Suspense
            fallback={
              <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
                Loading invite…
              </div>
            }
          >
            <JoinReferralClient code={code} vslUrl={vslUrl} />
          </Suspense>
        </div>
      </FullBleed>
    </div>
  );
}
