"use client";

import React, { useEffect, useState } from "react";
import { VELA_REFERRAL_API_URL } from "@/lib/pay/config";
import {
  friendlyAuthErrorMessage,
  getFirebaseIdToken,
  isFirebaseWebAuthConfigured,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  subscribeFirebaseUser,
  type PayFirebaseUser,
} from "@/lib/pay/firebase-auth";
import { SocialAuthButtons } from "@/components/pay/SocialAuthButtons";
import { CreatorHubCard } from "@/components/partner/CreatorHubCard";
import type { CreatorHubProfile } from "@/lib/pay/creator-partner";
import {
  buildJoinUrl,
  buildWhatsAppShareUrl,
} from "@/lib/referral/code";

export function ReferCardClient() {
  const firebaseEnabled = isFirebaseWebAuthConfigured();
  const [user, setUser] = useState<PayFirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [creatorProfile, setCreatorProfile] = useState<CreatorHubProfile | null>(null);
  const [creatorChecked, setCreatorChecked] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [status, setStatus] = useState<{
    friends_in_trial: number;
    friends_qualified_holding: number;
    months_earned_total: number;
    months_unclaimed_apple: number;
  } | null>(null);
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!firebaseEnabled) return;
    return subscribeFirebaseUser((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, [firebaseEnabled]);

  useEffect(() => {
    let cancelled = false;
    async function loadAccount() {
      if (!user) {
        setCreatorProfile(null);
        setCreatorChecked(false);
        setCode(null);
        setStatus(null);
        setQrSrc(null);
        return;
      }
      setCodeError(null);
      setCreatorChecked(false);
      try {
        const token = await getFirebaseIdToken();
        if (!token) return;

        // Check if this signed-in user is an active Creator Partner first.
        try {
          const partnerRes = await fetch("/api/partners/me", {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          });
          if (partnerRes.ok) {
            const partnerData = (await partnerRes.json()) as {
              creator?: CreatorHubProfile | null;
            };
            if (!cancelled && partnerData.creator) {
              setCreatorProfile(partnerData.creator);
              setCreatorChecked(true);
              return;
            }
          }
        } catch {
          // Fall through to standard referral card if partner check fails.
        }

        if (!cancelled) {
          setCreatorProfile(null);
          setCreatorChecked(true);
        }

        if (!VELA_REFERRAL_API_URL) {
          if (!cancelled) {
            setCodeError("Referral API URL is not configured yet.");
          }
          return;
        }

        const apiBase = VELA_REFERRAL_API_URL.replace(/\/+$/, "");
        const [codeRes, statusRes] = await Promise.all([
          fetch(`${apiBase}/code`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${apiBase}/status`, {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ]);
        if (!codeRes.ok) {
          throw new Error("Could not load your referral code.");
        }
        const data = (await codeRes.json()) as { code?: string };
        if (!cancelled && data.code) {
          setCode(data.code);
        }
        if (!cancelled && statusRes && statusRes.ok) {
          const s = (await statusRes.json()) as {
            friends_in_trial?: number;
            friends_qualified_holding?: number;
            months_earned_total?: number;
            months_unclaimed_apple?: number;
          };
          setStatus({
            friends_in_trial: Number(s.friends_in_trial ?? 0),
            friends_qualified_holding: Number(s.friends_qualified_holding ?? 0),
            months_earned_total: Number(s.months_earned_total ?? 0),
            months_unclaimed_apple: Number(s.months_unclaimed_apple ?? 0),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setCreatorChecked(true);
          setCodeError(
            err instanceof Error ? err.message : "Could not load your code."
          );
        }
      }
    }
    void loadAccount();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    if (!code) return;
    const joinUrl = buildJoinUrl(code);
    (async () => {
      try {
        const QRCode = await import("qrcode");
        const dataUrl = await QRCode.toDataURL(joinUrl, {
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
  }, [code]);

  async function handleProviderSignIn(providerFn: () => Promise<PayFirebaseUser | null>) {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await providerFn();
    } catch (err) {
      setAuthError(friendlyAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignIn(event: React.FormEvent) {
    event.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setAuthError(friendlyAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCopyLink() {
    if (!code || typeof navigator === "undefined") return;
    try {
      await navigator.clipboard.writeText(buildJoinUrl(code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  }

  if (!authReady) {
    return (
      <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-6 md:p-8 space-y-4">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint">
          Sign in to get your Crew Invite pass
        </p>
        <p className="font-sans text-sm text-inkMid">
          Use the same login you use in the VÉLA app.
        </p>
        <SocialAuthButtons
          disabled={authBusy}
          onAppleClick={() => void handleProviderSignIn(signInWithApple)}
          onGoogleClick={() => void handleProviderSignIn(signInWithGoogle)}
        />
        <form onSubmit={handleSignIn} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
            />
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={authBusy}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gold px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors disabled:opacity-50"
          >
            {authBusy ? "Signing in…" : "Sign in to view invite pass"}
          </button>
        </form>
        {authError ? (
          <p className="font-sans text-xs text-red-700" role="alert">
            {authError}
          </p>
        ) : null}
      </div>
    );
  }

  const joinUrl = code ? buildJoinUrl(code) : "";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-xs font-sans text-inkMid">
        <span>Signed in as {user.email}</span>
        <button
          type="button"
          onClick={() => void signOutFirebase()}
          className="font-mono uppercase tracking-[0.06em] text-gold underline underline-offset-2"
        >
          Switch account
        </button>
      </div>

      {codeError ? (
        <p className="font-sans text-sm text-red-700" role="alert">
          {codeError}
        </p>
      ) : null}

      {!creatorChecked ? (
        <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
          Loading…
        </div>
      ) : creatorProfile ? (
        <CreatorHubCard creator={creatorProfile} />
      ) : code ? (
        <div
          className="rounded-[22px] border-2 border-gold bg-night p-6 md:p-8 text-cream shadow-[0_12px_32px_rgba(26,37,64,0.28)] space-y-6"
          data-testid="refer-crew-card"
        >
          <div className="flex items-center justify-between gap-2 border-b border-cream/15 pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-goldSoft">
                VÉLA Crew Invite
              </p>
              <p className="font-display text-2xl text-cream mt-0.5">
                Give 30 days free · Get 1 month free
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <div className="rounded-2xl bg-cream p-3 shrink-0">
              {qrSrc ? (
                // eslint-disable-next-line @next/next/no-img-element -- inline QR data URL
                <img
                  src={qrSrc}
                  alt={`QR code for VÉLA referral code ${code}`}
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
                  Your crew code
                </p>
                <p
                  className="font-mono text-3xl font-semibold tracking-[0.22em] text-goldSoft mt-1"
                  data-testid="refer-code-display"
                >
                  {code}
                </p>
              </div>

              <p className="font-sans text-xs text-cream/75 leading-relaxed">
                Offline? Leave the tab open — it loads when you land, or snap a photo.
              </p>

              <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start pt-1">
                {qrSrc ? (
                  <a
                    href={qrSrc}
                    download={`vela-invite-${code}.png`}
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-gold px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors"
                  >
                    Save QR to Photos
                  </a>
                ) : null}
                <a
                  href={buildWhatsAppShareUrl(code)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-gold/70 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-cream hover:bg-gold hover:text-ink transition-colors"
                >
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyLink()}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-cream/30 px-4 py-2 font-mono text-xs uppercase tracking-[0.05em] text-cream/90 hover:border-cream transition-colors"
                >
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start pt-2 border-t border-cream/15">
                <a
                  href={`/api/referral/wallet/apple?code=${encodeURIComponent(code)}`}
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-cream/15 border border-cream/25 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.06em] text-cream hover:bg-cream/25 transition-colors"
                >
                  Add to Apple Wallet
                </a>
                <a
                  href={`/api/referral/wallet/google?code=${encodeURIComponent(code)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-cream/15 border border-cream/25 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.06em] text-cream hover:bg-cream/25 transition-colors"
                >
                  Add to Google Wallet
                </a>
              </div>

              {status ? (
                <div
                  className="grid grid-cols-3 gap-2 rounded-xl border border-cream/15 bg-cream/5 px-3 py-2.5 text-center"
                  data-testid="refer-live-status"
                >
                  <div>
                    <p className="font-mono text-lg font-semibold text-goldSoft">
                      {status.friends_in_trial}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-cream/60">
                      In trial
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-cream">
                      {status.friends_qualified_holding}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-cream/60">
                      7-day hold
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-goldSoft">
                      {status.months_earned_total}
                    </p>
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-cream/60">
                      Months earned
                    </p>
                  </div>
                </div>
              ) : null}

              <p className="font-mono text-[11px] text-cream/50 break-all">
                {joinUrl}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
          Loading your crew code…
        </div>
      )}
    </div>
  );
}
