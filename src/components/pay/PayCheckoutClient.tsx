"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { writeStoredAttribution } from "@/lib/pay/attribution";
import { usePersistedAttribution } from "@/lib/pay/use-persisted-attribution";
import { buildReferralCheckoutUrl } from "@/lib/pay/checkout-url";
import { VELA_REFERRAL_API_URL } from "@/lib/pay/config";
import { normalizeReferralCode } from "@/lib/referral/code";
import { findCreatorByCode, getCreatorOfferHeadline } from "@/lib/pay/creators";
import {
  createAccountWithEmail,
  friendlyAuthErrorMessage,
  getFirebaseIdToken,
  isEmailAlreadyInUseError,
  isFirebaseWebAuthConfigured,
  sendPasswordReset,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signOutFirebase,
  subscribeFirebaseUser,
  type PayFirebaseUser,
} from "@/lib/pay/firebase-auth";
import { SocialAuthButtons } from "@/components/pay/SocialAuthButtons";

type PayCheckoutClientProps = {
  siteOrigin?: string;
  initialReferralCode?: string;
  showReferralCodeInput?: boolean;
};

export function PayCheckoutClient({
  siteOrigin: _siteOrigin,
  initialReferralCode,
  showReferralCodeInput = false,
}: PayCheckoutClientProps) {
  const searchParams = useSearchParams();
  const firebaseEnabled = isFirebaseWebAuthConfigured();

  const [user, setUser] = useState<PayFirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseEnabled);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState(
    () =>
      normalizeReferralCode(initialReferralCode) ??
      findCreatorByCode(initialReferralCode)?.code ??
      ""
  );
  const [codeCleared, setCodeCleared] = useState(false);

  useEffect(() => {
    if (!firebaseEnabled) {
      return;
    }
    return subscribeFirebaseUser((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, [firebaseEnabled]);

  const persistedAttribution = usePersistedAttribution(searchParams);
  const referralMode = Boolean(initialReferralCode || showReferralCodeInput);
  const visitSentRef = useRef(false);

  useEffect(() => {
    const code = initialReferralCode?.trim();
    if (!code) return;
    writeStoredAttribution(
      { ...persistedAttribution, ref: code },
      {
        referralPath:
          typeof window !== "undefined" ? window.location.pathname : undefined,
      }
    );
  }, [initialReferralCode, persistedAttribution]);

  const activeCreator = useMemo(() => {
    const typedCreator = findCreatorByCode(manualCode);
    if (typedCreator) return typedCreator;
    if (codeCleared) return null;
    return (
      findCreatorByCode(initialReferralCode) ||
      findCreatorByCode(persistedAttribution.ref) ||
      null
    );
  }, [manualCode, codeCleared, initialReferralCode, persistedAttribution.ref]);

  const activeReferralCode = useMemo(() => {
    if (!referralMode && !activeCreator) return null;
    const typed = normalizeReferralCode(manualCode);
    if (typed) return typed;
    if (activeCreator) return activeCreator.code;
    if (codeCleared) return null;
    return (
      normalizeReferralCode(initialReferralCode) ||
      normalizeReferralCode(persistedAttribution.ref) ||
      null
    );
  }, [
    referralMode,
    activeCreator,
    manualCode,
    codeCleared,
    initialReferralCode,
    persistedAttribution.ref,
  ]);

  const attribution = useMemo(
    () =>
      activeReferralCode
        ? { ...persistedAttribution, ref: activeReferralCode }
        : persistedAttribution,
    [persistedAttribution, activeReferralCode]
  );

  const baseCheckoutUrl = useMemo(
    () => buildReferralCheckoutUrl(attribution),
    [attribution]
  );

  useEffect(() => {
    if (visitSentRef.current) return;
    if (typeof window === "undefined") return;
    if (process.env.NODE_ENV === "test") return;
    visitSentRef.current = true;
    try {
      const storageKey = "vela_visit_seed";
      let seed = window.sessionStorage.getItem(storageKey);
      if (!seed) {
        seed =
          typeof window.crypto?.randomUUID === "function"
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        window.sessionStorage.setItem(storageKey, seed);
      }
      const pathway = activeCreator
        ? "creator_affiliate"
        : activeReferralCode
        ? "crew_referral"
        : "web_paid_first";
      const refCode = activeCreator?.code ?? activeReferralCode ?? undefined;
      void fetch("/api/visit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pathway,
          path: window.location.pathname,
          refCode,
          utmSource: persistedAttribution.utm_source ?? undefined,
          utmMedium: persistedAttribution.utm_medium ?? undefined,
          utmCampaign: persistedAttribution.utm_campaign ?? undefined,
          sessionSeed: seed,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Best-effort analytics; never block checkout.
    }
  }, [
    activeCreator,
    activeReferralCode,
    persistedAttribution.utm_source,
    persistedAttribution.utm_medium,
    persistedAttribution.utm_campaign,
  ]);

  const checkoutUrl = useMemo(() => {
    if (!baseCheckoutUrl) return "";
    if (!user) return baseCheckoutUrl;
    return buildReferralCheckoutUrl(attribution, {
      appUserId: user.uid,
      email: user.email,
    });
  }, [attribution, baseCheckoutUrl, user]);

  async function attributeReferralIfNeeded() {
    const crewCode = normalizeReferralCode(activeReferralCode);
    if (!crewCode || !VELA_REFERRAL_API_URL) return;
    try {
      const idToken = await getFirebaseIdToken();
      if (!idToken) return;
      await fetch(`${VELA_REFERRAL_API_URL.replace(/\/+$/, "")}/attribute`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: crewCode }),
      });
    } catch {
      // Best-effort attribution; never block checkout redirect.
    }
  }

  async function handleSignedInCheckoutClick(
    event: React.MouseEvent<HTMLAnchorElement>
  ) {
    const crewCode = normalizeReferralCode(activeReferralCode);
    if (!crewCode || !VELA_REFERRAL_API_URL || !checkoutUrl) return;
    event.preventDefault();
    if (redirecting) return;
    setRedirecting(true);
    await attributeReferralIfNeeded();
    window.location.assign(checkoutUrl);
  }

  if (!baseCheckoutUrl) {
    return (
      <p className="font-sans text-sm text-inkMid" data-testid="pay-not-available">
        Not available yet
      </p>
    );
  }

  async function completePostSignIn(
    signedInUser: PayFirebaseUser,
    trackDropoff: boolean
  ) {
    if (trackDropoff && signedInUser.email) {
      const idToken = (await getFirebaseIdToken().catch(() => null))?.trim();
      if (idToken) {
        void fetch("/api/pay-dropoff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ email: signedInUser.email }),
          keepalive: true,
        }).catch(() => {});
      }
    }
    await attributeReferralIfNeeded();
    const targetUrl = buildReferralCheckoutUrl(attribution, {
      appUserId: signedInUser.uid,
      email: signedInUser.email,
    });
    if (targetUrl) {
      setRedirecting(true);
      window.location.assign(targetUrl);
    }
  }

  async function handleProviderSignIn(providerFn: () => Promise<PayFirebaseUser | null>) {
    setResetNotice(null);
    setAuthError(null);
    setAuthBusy(true);
    try {
      const signedInUser = await providerFn();
      if (signedInUser) {
        await completePostSignIn(signedInUser, signedInUser.isNewUser ?? true);
      }
    } catch (err) {
      setAuthError(friendlyAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleEmailSubmit(event: React.FormEvent) {
    event.preventDefault();
    setResetNotice(null);
    if (!email.trim() || !password) {
      setAuthError("Enter your email and password.");
      return;
    }
    setAuthError(null);
    setAuthBusy(true);
    try {
      const signedInUser = isSignUp
        ? await createAccountWithEmail(email, password)
        : await signInWithEmail(email, password);
      if (signedInUser) {
        await completePostSignIn(signedInUser, isSignUp);
      }
    } catch (err) {
      if (isSignUp && isEmailAlreadyInUseError(err)) {
        setIsSignUp(false);
      }
      setAuthError(friendlyAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleForgotPassword() {
    setResetNotice(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setAuthError("Enter your email address first, then tap Forgot password.");
      return;
    }
    setAuthError(null);
    setAuthBusy(true);
    try {
      await sendPasswordReset(trimmed);
      setResetNotice(`Password reset email sent to ${trimmed}. Check your inbox.`);
    } catch (err) {
      setAuthError(friendlyAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  }

  const requiresSignIn = firebaseEnabled && (!authReady || !user);

  return (
    <div className="space-y-8">
      <div className="rounded-[18px] border border-warmLine bg-parchment/50 p-6 md:p-8">
        {activeCreator ? (
          <div
            className="mb-5 rounded-xl border border-gold/60 bg-night px-4 py-3 text-cream"
            data-testid="creator-offer-banner"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-goldSoft">
                {getCreatorOfferHeadline(activeCreator)}
              </p>
              {showReferralCodeInput ? (
                <button
                  type="button"
                  onClick={() => {
                    setManualCode("");
                    setCodeCleared(true);
                  }}
                  className="font-mono text-[11px] uppercase tracking-[0.08em] text-goldSoft underline underline-offset-2"
                  data-testid="referral-code-change-btn"
                >
                  Change
                </button>
              ) : null}
            </div>
            <p className="mt-1 font-sans text-xs text-cream/80">
              Web-exclusive 30-day free trial applied with code {activeCreator.code}.
            </p>
          </div>
        ) : activeReferralCode ? (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-gold/15 px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-ink"
              data-testid="referral-code-applied-pill"
            >
              30-day free trial applied · Code {activeReferralCode}
            </div>
            {showReferralCodeInput ? (
              <button
                type="button"
                onClick={() => {
                  setManualCode("");
                  setCodeCleared(true);
                }}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-gold underline underline-offset-2"
                data-testid="referral-code-change-btn"
              >
                Change
              </button>
            ) : null}
          </div>
        ) : showReferralCodeInput ? (
          <div className="mb-5 rounded-xl border border-warmLine bg-cream px-4 py-3">
            <label
              htmlFor="crew-referral-code-input"
              className="block font-mono text-[11px] uppercase tracking-[0.14em] text-inkMid mb-1.5"
            >
              Have a crew or creator code? (Upgrades trial to 30 days free)
            </label>
            <input
              id="crew-referral-code-input"
              type="text"
              maxLength={32}
              placeholder="e.g. K7M9P2"
              value={manualCode}
              onChange={(e) => {
                setCodeCleared(false);
                setManualCode(e.target.value.toUpperCase());
              }}
              className="w-full sm:w-56 rounded-lg border border-warmLine bg-parchment/40 px-3 py-1.5 font-mono text-sm uppercase tracking-[0.16em] text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
              data-testid="crew-referral-code-input"
            />
          </div>
        ) : null}
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint mb-2">
          {requiresSignIn ? "Step 1 · Your VÉLA login" : "Step 2 · Secure checkout"}
        </p>

        {requiresSignIn ? (
          <div className="space-y-5" data-testid="pay-auth-gate">
            <p className="font-sans text-sm text-inkMid leading-relaxed">
              {isSignUp
                ? "Create your VÉLA account — you'll use this same login in the app."
                : "Sign in to your VÉLA account to continue to checkout."}
            </p>

            <SocialAuthButtons
              disabled={authBusy || redirecting || !authReady}
              onAppleClick={() => void handleProviderSignIn(signInWithApple)}
              onGoogleClick={() => void handleProviderSignIn(signInWithGoogle)}
            />

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-warmLine bg-cream px-3.5 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
                />
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-warmLine bg-cream pl-3.5 pr-16 py-2.5 font-sans text-sm text-ink placeholder:text-inkFaint focus:border-gold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    data-testid="pay-toggle-password"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 font-mono text-[11px] uppercase tracking-[0.06em] text-inkMid hover:text-ink"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {isSignUp ? (
                <p className="font-sans text-xs text-inkMid">
                  <span className="font-semibold text-ink">Tip:</span> Tap{" "}
                  <span className="font-semibold text-ink">Save Password</span> if your phone asks
                  — it lets you 1-tap sign in when you open VÉLA.
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={authBusy || redirecting || !authReady}
                  className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-xl bg-gold px-7 py-3 font-mono text-xs font-semibold uppercase tracking-[0.05em] text-ink hover:bg-yellow-600 transition-colors disabled:opacity-50"
                  data-testid="pay-signin-email"
                >
                  {redirecting
                    ? "Opening checkout…"
                    : isSignUp
                      ? "Continue to checkout"
                      : "Sign in & continue to checkout"}
                </button>

                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSignUp((prev) => !prev);
                      setAuthError(null);
                      setResetNotice(null);
                    }}
                    className="font-sans text-xs text-inkMid underline underline-offset-2 hover:text-ink"
                  >
                    {isSignUp
                      ? "Already have a VÉLA account? Sign in"
                      : "New to VÉLA? Create an account"}
                  </button>
                  {!isSignUp ? (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleForgotPassword()}
                      className="font-sans text-xs text-inkMid underline underline-offset-2 hover:text-ink disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  ) : null}
                </div>
              </div>
            </form>

            {authError ? (
              <p className="font-sans text-xs text-red-700" role="alert">
                {authError}
              </p>
            ) : null}
            {resetNotice ? (
              <p className="font-sans text-xs text-inkMid" role="status">
                {resetNotice}
              </p>
            ) : null}

            <p className="font-sans text-xs text-inkFaint leading-relaxed">
              Already subscribed through the App Store or Google Play? Open VÉLA instead — you
              don&apos;t need to subscribe again here.
            </p>
          </div>
        ) : (
          <div>
            {user ? (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warmLine bg-cream px-4 py-3 text-sm">
                <span className="font-sans text-inkMid">
                  Signed in as{" "}
                  <strong className="font-medium text-ink">
                    {user.email ?? "your VÉLA account"}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => void signOutFirebase()}
                  className="font-mono text-xs uppercase tracking-[0.04em] text-gold underline underline-offset-2"
                >
                  Switch account
                </button>
              </div>
            ) : null}
            <p className="font-sans text-sm text-inkMid leading-relaxed mb-6">
              {redirecting
                ? "Taking you to secure checkout…"
                : activeReferralCode
                  ? "Pay securely via Stripe. After your 30-day free trial starts, open VÉLA and sign in — Core is ready."
                  : "Pay securely via Stripe. After your two-week free trial starts, open VÉLA and sign in — Core is ready."}
            </p>
            <a
              href={checkoutUrl}
              onClick={(e) => void handleSignedInCheckoutClick(e)}
              className="inline-flex min-h-12 w-full sm:w-auto items-center justify-center rounded-xl px-8 py-3 font-mono text-sm font-semibold uppercase tracking-[0.03em] transition-colors bg-gold text-ink hover:bg-yellow-600"
              data-testid="pay-checkout-cta"
            >
              {redirecting ? "Opening checkout…" : "Continue to secure checkout"}
            </a>
            <p className="mt-4 font-sans text-xs text-inkFaint leading-relaxed">
              Already subscribed through the App Store or Google Play? Open VÉLA instead — you
              don&apos;t need to subscribe again here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
