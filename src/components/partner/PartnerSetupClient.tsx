"use client";

import React, { useEffect, useState } from "react";
import {
  createAccountWithEmail,
  friendlyAuthErrorMessage,
  getFirebaseIdToken,
  isEmailAlreadyInUseError,
  isFirebaseWebAuthConfigured,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  subscribeFirebaseUser,
  type PayFirebaseUser,
} from "@/lib/pay/firebase-auth";
import { formatUsdCents } from "@/lib/pay/creator-ledger";
import type { CreatorHubProfile } from "@/lib/pay/creator-partner";
import { SocialAuthButtons } from "@/components/pay/SocialAuthButtons";
import { CreatorHubCard } from "@/components/partner/CreatorHubCard";

type PartnerSetupClientProps = {
  inviteToken: string;
  terms: {
    code: string;
    display_name: string;
    email: string | null;
    commission_rate: number;
    payout_window_months: number;
    refund_buffer_days: number;
    min_payout_cents: number;
  };
};

export function PartnerSetupClient({
  inviteToken,
  terms,
}: PartnerSetupClientProps) {
  const firebaseEnabled = isFirebaseWebAuthConfigured();
  const [user, setUser] = useState<PayFirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState(terms.email ?? "");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activating, setActivating] = useState(false);
  const [activationError, setActivationError] = useState<string | null>(null);
  const [activatedCreator, setActivatedCreator] =
    useState<CreatorHubProfile | null>(null);

  const ratePct = `${Math.round(terms.commission_rate * 1000) / 10}%`;

  useEffect(() => {
    if (!firebaseEnabled) return;
    return subscribeFirebaseUser((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, [firebaseEnabled]);

  useEffect(() => {
    let cancelled = false;
    async function activate() {
      if (!user || activatedCreator) return;
      setActivating(true);
      setActivationError(null);
      try {
        const idToken = await getFirebaseIdToken();
        if (!idToken) return;
        const res = await fetch("/api/partners/setup", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ token: inviteToken }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          creator?: CreatorHubProfile;
        };
        if (!res.ok) {
          if (!cancelled) {
            if (res.status === 404) {
              setActivationError(
                "This invite link has already been used or is no longer valid."
              );
            } else if (res.status === 409) {
              setActivationError(
                "This VÉLA account is already linked to another creator profile."
              );
            } else {
              setActivationError(
                data.error ?? "Could not activate your Creator Partner account."
              );
            }
          }
          return;
        }
        if (!cancelled && data.creator) {
          setActivatedCreator(data.creator);
        }
      } catch {
        if (!cancelled) {
          setActivationError(
            "Network error while activating your Creator Partner account."
          );
        }
      } finally {
        if (!cancelled) setActivating(false);
      }
    }
    void activate();
    return () => {
      cancelled = true;
    };
  }, [user, inviteToken, activatedCreator]);

  async function handleProviderSignIn(
    providerFn: () => Promise<PayFirebaseUser | null>
  ) {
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

  async function handleEmailSubmit(event: React.FormEvent) {
    event.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (mode === "signup") {
        await createAccountWithEmail(email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      if (mode === "signup" && isEmailAlreadyInUseError(err)) {
        setMode("signin");
      }
      setAuthError(friendlyAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }

  if (activatedCreator) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 font-sans text-sm text-emerald-900">
          Welcome, {activatedCreator.display_name}! Your Creator Partner Hub is now active. You
          can come back anytime at <strong>velaforcrew.com/refer</strong>.
        </div>
        <CreatorHubCard creator={activatedCreator} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-warmLine bg-night px-5 py-5 text-cream space-y-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-goldSoft">
          Your signed partner terms
        </p>
        <div className="grid sm:grid-cols-2 gap-3 text-sm font-sans">
          <div>
            <p className="text-cream/60 text-xs">Partner Code</p>
            <p className="font-mono text-base text-goldSoft">{terms.code}</p>
          </div>
          <div>
            <p className="text-cream/60 text-xs">Commission</p>
            <p className="font-mono text-base text-goldSoft">
              {ratePct} of net
            </p>
          </div>
          <div>
            <p className="text-cream/60 text-xs">Payout Window</p>
            <p className="font-mono text-base text-cream">
              {terms.payout_window_months} months
            </p>
          </div>
          <div>
            <p className="text-cream/60 text-xs">Refund Buffer / Min Payout</p>
            <p className="font-mono text-base text-cream">
              {terms.refund_buffer_days} days /{" "}
              {formatUsdCents(terms.min_payout_cents)}
            </p>
          </div>
        </div>
      </div>

      {!authReady ? (
        <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-8 font-sans text-sm text-inkMid">
          Loading…
        </div>
      ) : user ? (
        <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-6 space-y-4">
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
          {activating ? (
            <p className="font-sans text-sm text-inkMid">
              Activating your Creator Partner Hub…
            </p>
          ) : null}
          {activationError ? (
            <p className="font-sans text-sm text-red-700" role="alert">
              {activationError}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-6 md:p-8 space-y-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint">
              Sign in or create your VÉLA account to activate
            </p>
            <p className="mt-1 font-sans text-sm text-inkMid">
              Use the same login you use (or want to use) in the VÉLA app.
            </p>
          </div>
          <SocialAuthButtons
            disabled={authBusy}
            onAppleClick={() => void handleProviderSignIn(signInWithApple)}
            onGoogleClick={() => void handleProviderSignIn(signInWithGoogle)}
          />
          <form onSubmit={handleEmailSubmit} className="space-y-3">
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
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                required
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={authBusy}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-gold px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors disabled:opacity-50"
              >
                {authBusy
                  ? "Working…"
                  : mode === "signup"
                    ? "Create account & activate"
                    : "Sign in & activate"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setMode((prev) => (prev === "signup" ? "signin" : "signup"))
                }
                className="font-mono text-xs uppercase tracking-[0.06em] text-gold underline underline-offset-2"
              >
                {mode === "signup"
                  ? "Already have an account? Sign in"
                  : "Need an account? Create one"}
              </button>
            </div>
          </form>
          {authError ? (
            <p className="font-sans text-xs text-red-700" role="alert">
              {authError}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
