"use client";

import React, { useEffect, useState } from "react";
import type { CreatorHubProfile } from "@/lib/pay/creator-partner";

type CreatorHubCardProps = {
  creator: CreatorHubProfile;
};

export function CreatorHubCard({ creator }: CreatorHubCardProps) {
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shareUrl = creator.share_url;
  const shareUrlDisplay = shareUrl.replace(/^https?:\/\//, "");
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Try VÉLA free for 30 days (instead of 14) with my link: ${shareUrl}`
  )}`;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const QRCode = await import("qrcode");
        const dataUrl = await QRCode.toDataURL(shareUrl, {
          margin: 2,
          width: 240,
          color: { dark: "#1A2540", light: "#FAF6F0" },
        });
        if (!cancelled) setQrSrc(dataUrl);
      } catch {
        if (!cancelled) setQrSrc(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [shareUrl]);

  async function handleCopyLink() {
    if (typeof navigator === "undefined") return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  }

  return (
    <div
      className="rounded-[22px] border-2 border-gold bg-night p-6 md:p-8 text-cream shadow-[0_12px_32px_rgba(26,37,64,0.28)] space-y-6"
      data-testid="creator-hub-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream/15 pb-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-goldSoft">
            VÉLA Creator Partner
          </p>
          <p className="font-display text-2xl md:text-3xl text-cream mt-0.5">
            {creator.display_name}
          </p>
        </div>
        <a
          href={creator.dashboard_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-10 items-center justify-center rounded-xl bg-gold px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors"
        >
          Open Live Dashboard
        </a>
      </div>

      <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
        <div className="rounded-2xl bg-cream p-3 shrink-0">
          {qrSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- inline QR data URL
            <img
              src={qrSrc}
              alt={`QR code for ${creator.display_name}'s VÉLA partner link`}
              width={220}
              height={220}
              className="block"
            />
          ) : (
            <div className="w-[220px] h-[220px] flex items-center justify-center font-mono text-xs text-inkFaint">
              Generating QR…
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-4 text-center sm:text-left">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/60">
              Your partner code
            </p>
            <p
              className="font-mono text-3xl font-semibold tracking-[0.18em] text-goldSoft mt-1 break-all"
              data-testid="creator-code-display"
            >
              {creator.code}
            </p>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cream/60">
              Your personal share link
            </p>
            <p className="font-mono text-sm text-cream mt-1 break-all">
              {shareUrlDisplay}
            </p>
          </div>

          <p className="font-sans text-xs text-cream/75 leading-relaxed">
            Anyone who signs up through your link gets a full 30-day free trial (extra 2 weeks
            free), and your earnings track live in your Partner Dashboard.
          </p>

          <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start pt-1">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-gold px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors"
            >
              {copied ? "Copied!" : "Copy link"}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-gold/70 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-cream hover:bg-gold hover:text-ink transition-colors"
            >
              WhatsApp
            </a>
            {qrSrc ? (
              <a
                href={qrSrc}
                download={`vela-partner-${creator.code.toLowerCase()}.png`}
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-cream/30 px-4 py-2 font-mono text-xs uppercase tracking-[0.05em] text-cream/90 hover:border-cream transition-colors"
              >
                Save QR
              </a>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start pt-2 border-t border-cream/15">
            <a
              href={`/api/partners/wallet/apple?code=${encodeURIComponent(creator.code)}`}
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-cream/15 border border-cream/25 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.06em] text-cream hover:bg-cream/25 transition-colors"
            >
              Add to Apple Wallet
            </a>
            <a
              href={creator.dashboard_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-cream/15 border border-cream/25 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.06em] text-cream hover:bg-cream/25 transition-colors"
            >
              Partner Dashboard →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
