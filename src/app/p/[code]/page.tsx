import type { Metadata } from "next";
import { Suspense } from "react";
import { FullBleed } from "@/components/FullBleed";
import { PayCheckoutClient } from "@/components/pay/PayCheckoutClient";
import { TrialLinkReminderCard } from "@/components/referral/TrialLinkReminderCard";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  findCreatorByCode,
  normalizeCreatorCode,
  type CreatorProfile,
} from "@/lib/pay/creators";
import { FOUNDING_CLOSES, isFoundingCrewActive } from "@/lib/foundingCrew";
import { pricingCopy } from "@/lib/pricing";

export const dynamic = "force-dynamic";

type PartnerPageProps = {
  params: Promise<{ code: string }>;
};

async function resolveCreator(rawCode: string): Promise<CreatorProfile | null> {
  const normalized = normalizeCreatorCode(rawCode);
  if (normalized) {
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data } = await supabase
        .from("creators")
        .select("code, display_name")
        .eq("code", normalized)
        .eq("active", true)
        .maybeSingle();
      if (data) {
        return {
          code: data.code,
          displayName: data.display_name,
        };
      }
    }
  }
  return findCreatorByCode(rawCode);
}

export async function generateMetadata({
  params,
}: PartnerPageProps): Promise<Metadata> {
  const { code: rawCode } = await params;
  const creator = await resolveCreator(rawCode);
  return {
    title: creator
      ? `${creator.displayName} × VÉLA — 30-Day Free Trial`
      : "30-Day Free Trial — VÉLA Core",
    description: creator
      ? `Start with a web-exclusive 30-day free trial of VÉLA Core via ${creator.displayName}.`
      : "Start with a 30-day free trial of VÉLA Core built around your cabin crew roster.",
    robots: { index: false, follow: false },
  };
}

function PartnerCheckoutFallback() {
  return (
    <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
      Loading checkout…
    </div>
  );
}

export default async function CreatorPartnerPage({ params }: PartnerPageProps) {
  const { code: rawCode } = await params;
  const creator = await resolveCreator(rawCode);
  const foundingActive = isFoundingCrewActive();

  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-20 pb-8 md:pb-10">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-3">
            {creator
              ? `${creator.displayName} · Exclusive 30-Day Free Trial`
              : "Partner Invite · 30-Day Free Trial"}
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
            {creator
              ? `Get 30 days free with ${creator.displayName}.`
              : "Your roster, planned around your body clock."}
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
                &mdash; so you can enjoy your layovers, and get your days off back.
              </p>
            </div>
            <p className="font-sans text-sm md:text-base font-medium text-inkMid leading-relaxed">
              {creator ? (
                <>
                  Because you came through {creator.displayName}&apos;s link, you get{" "}
                  <strong className="font-semibold text-ink">a full 30 days free</strong> (an extra
                  2 weeks on top of our standard trial). Zero charge until you decide to stay.
                </>
              ) : (
                <>
                  Enter your partner or crew code below to unlock{" "}
                  <strong className="font-semibold text-ink">a full 30 days free</strong> (an extra
                  2 weeks on top of our standard trial). Zero charge until you decide to stay.
                </>
              )}
            </p>
          </div>

          <ol className="mt-6 grid sm:grid-cols-3 gap-3">
            {[
              { step: "1", label: "Create your VÉLA login" },
              { step: "2", label: "Start your 30-day free trial" },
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
                {foundingActive
                  ? `Partner offer · Founding Crew rate · Closes ${FOUNDING_CLOSES}`
                  : "Partner offer · VÉLA Core"}
              </p>
              <p className="font-mono text-xs text-cream/80">Cancel anytime</p>
            </div>
            <p className="mt-2 font-display text-2xl md:text-3xl font-normal text-goldSoft leading-snug">
              30 days free &mdash; $0 due today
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
                <strong className="font-medium text-cream">{pricingCopy.annual}/year</strong> or{" "}
                {pricingCopy.monthly}/month.
              </p>
            )}
            <p className="mt-2.5 font-sans text-xs text-cream/85 leading-relaxed">
              Includes Good Time to Call (family link), Route Recovery for smarter bidding, and Paycheck Logbook.
            </p>
            <p className="mt-1.5 font-sans text-xs text-cream/65">
              Available now on iPhone (App Store) and Android (Google Play).
            </p>
          </div>
          <p className="mt-3 text-center font-sans text-xs text-inkMid">
            Built by crew, for crew &mdash; 100% independent of any airline.
          </p>
        </div>
      </FullBleed>

      <FullBleed className="bg-cream pb-16 md:pb-24">
        <div className="max-w-2xl mx-auto px-6 md:px-8">
          <div id="checkout">
            <Suspense fallback={<PartnerCheckoutFallback />}>
              <PayCheckoutClient
                initialReferralCode={creator?.code}
                showReferralCodeInput={!creator}
              />
            </Suspense>
          </div>
          {creator ? (
            <div className="mt-8">
              <TrialLinkReminderCard code={creator.code} kind="creator" />
            </div>
          ) : null}
        </div>
      </FullBleed>
    </div>
  );
}
