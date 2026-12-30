import type { Metadata } from "next";
import Link from "next/link";
import { FullBleed } from "@/components/FullBleed";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { PartnerSetupClient } from "@/components/partner/PartnerSetupClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Creator Partner Setup — VÉLA",
  robots: { index: false, follow: false },
};

type PartnerSetupPageProps = {
  params: Promise<{ token: string }>;
};

export default async function PartnerSetupPage({
  params,
}: PartnerSetupPageProps) {
  const { token } = await params;
  const trimmedToken = token?.trim() ?? "";
  const supabase = getSupabaseAdmin();

  const { data: creator } =
    supabase && trimmedToken
      ? await supabase
          .from("creators")
          .select(
            "code, display_name, email, commission_rate, payout_window_months, refund_buffer_days, min_payout_cents"
          )
          .eq("invite_token", trimmedToken)
          .maybeSingle()
      : { data: null };

  return (
    <div className="w-full">
      <FullBleed className="pt-12 md:pt-20 pb-16 md:pb-24 bg-cream">
        <div className="max-w-2xl mx-auto px-6 md:px-8 space-y-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-3">
              VÉLA Creator Partner Setup
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
              {creator
                ? `Welcome, ${creator.display_name}.`
                : "Invite link unavailable"}
            </h1>
            {creator ? (
              <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed">
                Review your partner terms below and sign in to VÉLA to activate your Creator Hub,
                QR code, Apple Wallet pass, and live Partner Dashboard.
              </p>
            ) : (
              <div className="space-y-4">
                <p className="font-sans text-base text-inkMid leading-relaxed">
                  This one-time setup link has already been used or is no longer valid. If you
                  already activated your account, sign in on your Creator Hub page.
                </p>
                <Link
                  href="/refer"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gold px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors"
                >
                  Go to Creator Hub
                </Link>
              </div>
            )}
          </div>

          {creator ? (
            <PartnerSetupClient
              inviteToken={trimmedToken}
              terms={{
                code: creator.code,
                display_name: creator.display_name,
                email: creator.email,
                commission_rate: Number(creator.commission_rate),
                payout_window_months: Number(creator.payout_window_months),
                refund_buffer_days: Number(creator.refund_buffer_days),
                min_payout_cents: Number(creator.min_payout_cents),
              }}
            />
          ) : null}
        </div>
      </FullBleed>
    </div>
  );
}
