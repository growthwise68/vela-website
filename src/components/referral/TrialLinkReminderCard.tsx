"use client";

import React, { useState } from "react";

export function TrialLinkReminderCard({
  code,
  kind = "crew",
}: {
  code: string;
  kind?: "crew" | "creator";
}) {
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
        body: JSON.stringify({ email: remindEmail.trim(), code, kind }),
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
  );
}
