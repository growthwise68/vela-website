import type { Metadata } from "next";
import { FullBleed } from "@/components/FullBleed";

export const dynamic = "force-dynamic";

const PARTNER_LINK_API_URL =
  process.env.VELA_PARTNER_LINK_API_URL?.trim() ||
  "https://zajrtrwhqjsyfyskyftp.supabase.co/functions/v1/vela-partner-link";

export const metadata: Metadata = {
  title: "VÉLA — Crew Status",
  description: "Private, revocable status link showing whether it is a good time to call.",
  robots: { index: false, follow: false },
};

type StatusBadge =
  | "free_to_call"
  | "likely_resting"
  | "in_flight"
  | "recovery_day";

const BADGE_COPY: Record<
  StatusBadge,
  { label: string; hint: string; dotClass: string; pillClass: string }
> = {
  free_to_call: {
    label: "Free to call",
    hint: "Awake and off flight — likely a good time to reach out.",
    dotClass: "bg-emerald-400",
    pillClass: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  },
  likely_resting: {
    label: "Likely resting",
    hint: "Inside a scheduled sleep window — maybe send a quiet text instead.",
    dotClass: "bg-sky-300",
    pillClass: "border-sky-300/40 bg-sky-300/10 text-sky-100",
  },
  in_flight: {
    label: "In flight",
    hint: "Currently in the air — messages will come through after landing.",
    dotClass: "bg-goldSoft",
    pillClass: "border-gold/50 bg-gold/15 text-goldSoft",
  },
  recovery_day: {
    label: "Recovery day — low energy",
    hint: "Catching up after a long duty — keep it light and unhurried.",
    dotClass: "bg-amber-300",
    pillClass: "border-amber-300/40 bg-amber-300/10 text-amber-100",
  },
};

function formatClock(nowMs: number, offsetMin: number): string {
  const d = new Date(nowMs + offsetMin * 60_000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function formatOffsetDiff(currentOffsetMin: number, homeOffsetMin: number): string {
  const diff = currentOffsetMin - homeOffsetMin;
  if (diff === 0) return "Same time as home";
  const direction = diff > 0 ? "ahead of" : "behind";
  const abs = Math.abs(diff);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  if (mins === 0) return `${hours}h ${direction} home`;
  return `${hours}h ${mins}m ${direction} home`;
}

function formatUpdatedAgo(updatedIso: string, nowMs: number): string {
  const updatedMs = Date.parse(updatedIso);
  if (!Number.isFinite(updatedMs)) return "recently";
  const diffMin = Math.max(0, Math.round((nowMs - updatedMs) / 60_000));
  if (diffMin < 1) return "just now";
  if (diffMin === 1) return "1 min ago";
  if (diffMin < 60) return `${diffMin} mins ago`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours === 1) return "1 hour ago";
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.round(diffHours / 24);
  return diffDays === 1 ? "1 day ago" : `${diffDays} days ago`;
}

function InactiveCard() {
  return (
    <FullBleed className="min-h-[70vh] flex items-center py-16">
      <div className="max-w-md mx-auto px-6 w-full">
        <div className="rounded-3xl border border-warmLine bg-night px-7 py-9 text-center text-cream shadow-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-goldSoft mb-3">
            VÉLA · Crew Status
          </p>
          <h1 className="font-display text-3xl font-normal text-cream mb-3">
            This link is turned off or expired
          </h1>
          <p className="font-sans text-sm text-cream/75 leading-relaxed">
            For privacy, crew can turn off or replace their link at any time. Ask them for their
            latest link if you need an update.
          </p>
        </div>
      </div>
    </FullBleed>
  );
}

type StatusPageProps = {
  params: Promise<{ token: string }>;
};

export default async function PartnerStatusPage({ params }: StatusPageProps) {
  const { token: rawToken } = await params;
  const token = (rawToken ?? "").trim();
  if (token.length < 16 || token.length > 128) {
    return <InactiveCard />;
  }

  let data: {
    displayName?: unknown;
    currentCity?: unknown;
    currentTzOffsetMin?: unknown;
    homeCity?: unknown;
    homeTzOffsetMin?: unknown;
    statusBadge?: unknown;
    statusNote?: unknown;
    updatedAt?: unknown;
  };
  try {
    const res = await fetch(
      `${PARTNER_LINK_API_URL}?token=${encodeURIComponent(token)}`,
      { cache: "no-store" },
    );
    if (!res.ok) {
      return <InactiveCard />;
    }
    data = await res.json();
  } catch {
    return <InactiveCard />;
  }

  const nowMs = Date.now();
  const displayName = String(data.displayName ?? "").trim();
  const currentCity = String(data.currentCity ?? "").trim() || "On the move";
  const currentOffsetMin = Number(data.currentTzOffsetMin ?? 0);
  const homeCity = String(data.homeCity ?? "").trim() || "Home";
  const homeOffsetMin = Number(data.homeTzOffsetMin ?? 0);
  const rawBadge = String(data.statusBadge ?? "free_to_call");
  const badgeKey: StatusBadge =
    rawBadge in BADGE_COPY ? (rawBadge as StatusBadge) : "free_to_call";
  const badge = BADGE_COPY[badgeKey];
  const statusNote = String(data.statusNote ?? "").trim();
  const updatedAt = String(data.updatedAt ?? "");

  return (
    <FullBleed className="min-h-[75vh] flex items-center py-12 md:py-20">
      <div className="max-w-lg mx-auto px-6 w-full">
        <div className="rounded-3xl border border-warmLine bg-night px-7 py-8 md:px-9 md:py-10 text-cream shadow-2xl">
          <div className="flex items-center justify-between gap-3 mb-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-goldSoft">
              VÉLA · Good Time to Call
            </p>
            <p className="font-mono text-[11px] text-cream/60">
              Updated {formatUpdatedAgo(updatedAt, nowMs)}
            </p>
          </div>

          {displayName ? (
            <p className="font-sans text-sm text-cream/75 mb-1">{displayName} is in</p>
          ) : (
            <p className="font-sans text-sm text-cream/75 mb-1">Currently in</p>
          )}
          <h1 className="font-display text-4xl md:text-5xl font-normal text-cream leading-tight">
            {currentCity}
          </h1>

          <div
            className={`mt-5 inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 text-sm font-medium ${badge.pillClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${badge.dotClass}`} aria-hidden="true" />
            <span>{badge.label}</span>
          </div>
          <p className="mt-3 font-sans text-sm text-cream/75 leading-relaxed">{badge.hint}</p>

          <div className="mt-7 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-cream/10 bg-cream/5 px-4 py-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream/60">
                Local · {currentCity}
              </p>
              <p className="mt-1 font-display text-3xl text-goldSoft tabular-nums">
                {formatClock(nowMs, currentOffsetMin)}
              </p>
            </div>
            <div className="rounded-2xl border border-cream/10 bg-cream/5 px-4 py-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream/60">
                Home · {homeCity}
              </p>
              <p className="mt-1 font-display text-3xl text-cream tabular-nums">
                {formatClock(nowMs, homeOffsetMin)}
              </p>
            </div>
          </div>

          <p className="mt-3 font-mono text-xs text-cream/65 text-center">
            {formatOffsetDiff(currentOffsetMin, homeOffsetMin)}
          </p>

          {statusNote ? (
            <div className="mt-6 rounded-xl border border-gold/25 bg-gold/10 px-4 py-3">
              <p className="font-sans text-sm text-cream leading-relaxed">&ldquo;{statusNote}&rdquo;</p>
            </div>
          ) : null}

          <p className="mt-7 pt-5 border-t border-cream/10 font-sans text-[11px] text-cream/55 text-center leading-relaxed">
            Private link — shares city, time difference, and rest status only. No hotel names,
            flight numbers, or live location.
          </p>
        </div>
      </div>
    </FullBleed>
  );
}
