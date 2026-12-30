"use client";

import React, { useCallback, useEffect, useState } from "react";

type AdminCreator = {
  code: string;
  display_name: string;
  email: string | null;
  firebase_uid: string | null;
  commission_rate: number;
  payout_window_months: number;
  refund_buffer_days: number;
  min_payout_cents: number;
  active: boolean;
  dashboard_token: string;
  invite_token: string | null;
  invite_consumed_at: string | null;
  created_at: string;
  share_url: string;
  dashboard_url: string;
  setup_url: string | null;
};

const SESSION_KEY = "vela_partner_admin_key";

export function PartnerAdminClient() {
  const [adminKey, setAdminKey] = useState("");
  const [keyInput, setKeyInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creators, setCreators] = useState<AdminCreator[]>([]);

  const [displayName, setDisplayName] = useState("");
  const [code, setCode] = useState("");
  const [commissionPercent, setCommissionPercent] = useState("25");
  const [payoutWindowMonths, setPayoutWindowMonths] = useState("12");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [latestSetupUrl, setLatestSetupUrl] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const fetchCreators = useCallback(async (key: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/partners/admin", {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (res.status === 401) {
        setUnlocked(false);
        setAdminKey("");
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(SESSION_KEY);
        }
        setError("Incorrect admin key. Please try again.");
        return;
      }
      if (!res.ok) {
        throw new Error("Could not load creators.");
      }
      const data = (await res.json()) as { creators: AdminCreator[] };
      setCreators(data.creators ?? []);
      setAdminKey(key);
      setUnlocked(true);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(SESSION_KEY, key);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load creators.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      void fetchCreators(saved);
    }
  }, [fetchCreators]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) return;
    await fetchCreators(trimmed);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLatestSetupUrl(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/partners/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminKey}`,
        },
        body: JSON.stringify({
          display_name: displayName.trim(),
          code: code.trim(),
          commission_percent: Number(commissionPercent),
          payout_window_months: Number(payoutWindowMonths),
          email: email.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        creator?: AdminCreator;
        setup_url?: string;
      };
      if (!res.ok) {
        if (res.status === 409) {
          setError("A creator with that code or email already exists.");
        } else {
          setError(data.error ?? "Could not create creator.");
        }
        return;
      }
      if (data.creator) {
        setCreators((prev) => [data.creator!, ...prev]);
      }
      if (data.setup_url) {
        setLatestSetupUrl(data.setup_url);
      }
      setDisplayName("");
      setCode("");
      setEmail("");
    } catch {
      setError("Network error while creating creator.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(
    creatorCode: string,
    payload: { active?: boolean; regenerate_invite?: boolean }
  ) {
    setError(null);
    try {
      const res = await fetch("/api/partners/admin", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminKey}`,
        },
        body: JSON.stringify({ code: creatorCode, ...payload }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        creator?: AdminCreator;
        setup_url?: string | null;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not update creator.");
        return;
      }
      if (data.creator) {
        setCreators((prev) =>
          prev.map((c) => (c.code === creatorCode ? data.creator! : c))
        );
      }
      if (payload.regenerate_invite && data.setup_url) {
        setLatestSetupUrl(data.setup_url);
      }
    } catch {
      setError("Network error while updating creator.");
    }
  }

  async function copyToClipboard(text: string) {
    if (typeof navigator === "undefined") return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      setTimeout(() => setCopiedText(null), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  }

  if (!unlocked) {
    return (
      <form
        onSubmit={handleUnlock}
        className="max-w-md rounded-2xl border border-warmLine bg-parchment/60 p-6 space-y-4"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-gold font-semibold">
            Private Admin
          </p>
          <p className="mt-1 font-sans text-sm text-inkMid">
            Enter your admin secret key to manage Creator Partners.
          </p>
        </div>
        <input
          type="password"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          placeholder="Admin secret key"
          required
          className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gold px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors disabled:opacity-50"
        >
          {loading ? "Checking…" : "Unlock"}
        </button>
        {error ? (
          <p className="font-sans text-xs text-red-700" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <p className="font-sans text-sm text-inkMid">
          Signed in to Creator Partner Admin.
        </p>
        <button
          type="button"
          onClick={() => {
            setUnlocked(false);
            setAdminKey("");
            setKeyInput("");
            if (typeof window !== "undefined") {
              window.sessionStorage.removeItem(SESSION_KEY);
            }
          }}
          className="font-mono text-xs uppercase tracking-[0.06em] text-gold underline underline-offset-2"
        >
          Lock
        </button>
      </div>

      {error ? (
        <div
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 font-sans text-sm text-red-800"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-warmLine bg-parchment/60 p-6 space-y-4"
      >
        <h2 className="font-display text-2xl text-ink">
          Add a signed creator
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-inkFaint">
              Display Name
            </span>
            <input
              type="text"
              required
              placeholder="Captain Alex"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink focus:border-gold focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-inkFaint">
              Code
            </span>
            <input
              type="text"
              required
              placeholder="CAPTAINALEX"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-mono text-sm uppercase text-ink focus:border-gold focus:outline-none"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-inkFaint">
              Email
            </span>
            <input
              type="email"
              required
              placeholder="alex@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink focus:border-gold focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-inkFaint">
                Commission %
              </span>
              <input
                type="number"
                required
                min="0.1"
                max="100"
                step="0.1"
                value={commissionPercent}
                onChange={(e) => setCommissionPercent(e.target.value)}
                className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink focus:border-gold focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-inkFaint">
                Payout (mo)
              </span>
              <input
                type="number"
                required
                min="1"
                step="1"
                value={payoutWindowMonths}
                onChange={(e) => setPayoutWindowMonths(e.target.value)}
                className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink focus:border-gold focus:outline-none"
              />
            </label>
          </div>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gold px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors disabled:opacity-50"
        >
          {submitting ? "Generating…" : "Generate one-time setup link"}
        </button>

        {latestSetupUrl ? (
          <div className="rounded-xl border border-gold bg-night p-4 text-cream space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-goldSoft">
              One-time setup link ready
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <code className="flex-1 min-w-0 font-mono text-xs text-cream break-all">
                {latestSetupUrl}
              </code>
              <button
                type="button"
                onClick={() => void copyToClipboard(latestSetupUrl)}
                className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg bg-gold px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors"
              >
                {copiedText === latestSetupUrl ? "Copied!" : "Copy link"}
              </button>
            </div>
          </div>
        ) : null}
      </form>

      <div className="space-y-4">
        <h2 className="font-display text-2xl text-ink">
          Creators ({creators.length})
        </h2>
        {creators.length === 0 ? (
          <p className="font-sans text-sm text-inkMid">No creators yet.</p>
        ) : (
          <div className="space-y-3">
            {creators.map((c) => {
              const ratePct = `${Math.round(c.commission_rate * 1000) / 10}%`;
              const statusLabel = c.active
                ? "Active"
                : c.invite_token
                  ? "Pending setup"
                  : "Paused";
              const statusClass = c.active
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : c.invite_token
                  ? "bg-amber-100 text-amber-800 border-amber-200"
                  : "bg-stone-200 text-stone-700 border-stone-300";

              return (
                <div
                  key={c.code}
                  className="rounded-xl border border-warmLine bg-parchment/40 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-display text-xl text-ink">
                          {c.display_name}
                        </p>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-inkMid">
                        {c.code} &middot; {ratePct} &middot;{" "}
                        {c.payout_window_months} mo &middot;{" "}
                        {c.email ?? "No email"}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={c.dashboard_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center justify-center rounded-lg border border-warmLine bg-cream px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-ink hover:border-gold transition-colors"
                      >
                        Dashboard
                      </a>
                      {c.setup_url ? (
                        <button
                          type="button"
                          onClick={() => void copyToClipboard(c.setup_url!)}
                          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-gold bg-cream px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-ink hover:bg-gold/10 transition-colors"
                        >
                          {copiedText === c.setup_url
                            ? "Copied setup link"
                            : "Copy setup link"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdate(c.code, {
                              regenerate_invite: true,
                            })
                          }
                          className="inline-flex min-h-9 items-center justify-center rounded-lg border border-warmLine bg-cream px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-inkMid hover:border-gold transition-colors"
                        >
                          New setup link
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void handleUpdate(c.code, { active: !c.active })
                        }
                        className={`inline-flex min-h-9 items-center justify-center rounded-lg px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors ${
                          c.active
                            ? "border border-red-300 bg-red-50 text-red-800 hover:bg-red-100"
                            : "bg-gold text-ink hover:bg-yellow-600"
                        }`}
                      >
                        {c.active ? "Pause / Revoke" : "Reactivate"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
