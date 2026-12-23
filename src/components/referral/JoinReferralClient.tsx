"use client";

import React, { useState } from "react";
import { PayCheckoutClient } from "@/components/pay/PayCheckoutClient";
import { pricingCopy } from "@/lib/pricing";

type JoinReferralClientProps = {
  code: string | null;
  vslUrl?: string;
};

export function JoinReferralClient({ code, vslUrl }: JoinReferralClientProps) {
  const [remindEmail, setRemindEmail] = useState("");
  const [remindState, setRemindState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [remindMessage, setRemindMessage] = useState<string | null>(null);

  async function handleRemindSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!code || !remindEmail.trim()) return;
    setRemindState("sending");
    setRemindMessage(null);
    try {
      const res = await fetch("/api/referral/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: remindEmail.trim(), code }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setRemindState("error");
        setRemindMessage(
          data.error === "email_unconfigured"
            ? "Email reminders are not configured yet — bookmark this page to come back after rest."
            : "Could not send reminder. Check your email address and try again."
        );
        return;
      }
      setRemindState("sent");
      setRemindMessage("Sent — check your inbox when you wake up.");
    } catch {
      setRemindState("error");
      setRemindMessage("Could not send reminder. Please try again.");
    }
  }

  return (
    <div className="space-y-12">
      {/* ABOVE THE FOLD: High-awareness fast path */}
      <section className="space-y-6">
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-gold font-semibold">
            {code ? `Crew invite · Code ${code}` : "Crew invite"}
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-light text-ink leading-tight border-b-2 border-gold pb-4">
            {code
              ? "Your crewmate unlocked a 30-day free trial for you."
              : "Your roster, planned around your body clock."}
          </h1>
          <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed">
            {code
              ? "Stop starting every trip already running on empty \u2014 and stop spending your days off just recovering. V\u00c9LA reads your actual roster and tells you what to do before your body hits a wall, so you sleep when sleep actually works, eat in sync with your body, stay sharp on duty, and have energy left for your life off the aircraft. You get 30 days free instead of 14 to feel the difference on your own schedule."
              : "That code didn\u2019t look right, but you can still start a 14-day free trial below or enter a 6-character crew code."}
          </p>
        </div>

        <div className="rounded-2xl border border-warmLine bg-night px-5 py-5 text-cream">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-goldSoft">
              {code ? "Crew referral · Founding Crew rate" : "Founding Crew rate"}
            </p>
            <p className="font-mono text-xs text-cream/80">Cancel anytime</p>
          </div>
          <p className="mt-2 font-display text-2xl md:text-3xl font-normal text-goldSoft leading-snug">
            {code ? "30 days free — $0 due today" : "14 days free — $0 due today"}
          </p>
          <p className="mt-2 font-sans text-sm text-cream/80 leading-relaxed">
            Then{" "}
            <strong className="font-semibold text-cream">
              {pricingCopy.foundingMonthlyEquivalent}/month
            </strong>{" "}
            (billed yearly at {pricingCopy.foundingAnnual}/yr vs.{" "}
            <span className="line-through text-cream/45">{pricingCopy.annual}/yr</span>), or{" "}
            {pricingCopy.monthly}/month.
          </p>
        </div>

        <PayCheckoutClient
          initialReferralCode={code ?? undefined}
          showReferralCodeInput={!code}
        />

        {code ? (
          <div className="rounded-[18px] border border-warmLine bg-parchment/60 p-5 md:p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-inkFaint mb-1.5">
              Just landed and exhausted?
            </p>
            <p className="font-sans text-sm text-inkMid mb-3">
              Send this 30-day trial link to your inbox in 3 seconds and finish after you sleep.
            </p>
            <form
              onSubmit={handleRemindSubmit}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="email"
                required
                placeholder="your.email@example.com"
                value={remindEmail}
                onChange={(e) => setRemindEmail(e.target.value)}
                className="flex-1 rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
                data-testid="referral-remind-email"
              />
              <button
                type="submit"
                disabled={remindState === "sending" || remindState === "sent"}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border-2 border-gold px-5 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-gold transition-colors disabled:opacity-50"
                data-testid="referral-remind-submit"
              >
                {remindState === "sending"
                  ? "Sending…"
                  : remindState === "sent"
                    ? "Sent"
                    : "Email me this link"}
              </button>
            </form>
            {remindMessage ? (
              <p className="mt-2 font-sans text-xs text-inkMid" role="status">
                {remindMessage}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* BELOW THE FOLD: Medium-awareness VSL + proof */}
      <section className="space-y-8 border-t border-warmLine pt-10">
        {vslUrl ? (
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-gold font-semibold">
              See VÉLA in 90 seconds
            </p>
            <div className="overflow-hidden rounded-2xl border border-warmLine bg-night">
              <video
                src={vslUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full aspect-video"
              />
            </div>
          </div>
        ) : null}

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-warmLine bg-parchment/50 p-5">
            <h2 className="font-display text-xl text-ink mb-2">Fatigue &amp; the 3am wall</h2>
            <p className="font-sans text-sm text-inkMid leading-relaxed">
              Back-to-back duties, red-eyes, and early starts build fatigue fast — until your body
              wants to shut down on the jumpseat or in the galley. VÉLA shows you when that wall is
              coming before you even pack your bag, and how to stay ahead of it.
            </p>
          </div>
          <div className="rounded-xl border border-warmLine bg-parchment/50 p-5">
            <h2 className="font-display text-xl text-ink mb-2">
              Sleeping &amp; eating at the wrong time
            </h2>
            <p className="font-sans text-sm text-inkMid leading-relaxed">
              Sleeping in a blackout hotel room when your body thinks it&rsquo;s midday leaves you
              waking up wrecked. Eating a crew meal at 3am body time hits digestion and recovery hard.
              VÉLA times your sleep, meals, light, and caffeine around where your body actually is.
            </p>
          </div>
          <div className="rounded-xl border border-warmLine bg-parchment/50 p-5">
            <h2 className="font-display text-xl text-ink mb-2">Days off spent surviving</h2>
            <p className="font-sans text-sm text-inkMid leading-relaxed">
              Too many crew spend their days off just trying to feel human again before the next
              trip. Built by long-haul crew — and completely independent of any airline — VÉLA helps
              you recover faster so you get your life back on the ground.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
