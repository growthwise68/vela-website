import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Window } from "happy-dom";

let nextSocialUser: {
  uid: string;
  email: string | null;
  isNewUser?: boolean;
} | null = null;

const mockSearchParams = new URLSearchParams();

mock.module("next/navigation", {
  namedExports: {
    useSearchParams: () => mockSearchParams,
  },
});

mock.module("@/lib/pay/checkout-url", {
  namedExports: {
    buildRevenueCatCheckoutUrl: () => "https://pay.rev.cat/example/",
    buildReferralCheckoutUrl: () => "https://pay.rev.cat/example/",
  },
});

mock.module("@/lib/pay/firebase-auth", {
  namedExports: {
    createAccountWithEmail: async () => null,
    friendlyAuthErrorMessage: (err: unknown) => String(err),
    getFirebaseIdToken: async () => "test-id-token",
    isEmailAlreadyInUseError: () => false,
    isFirebaseWebAuthConfigured: () => true,
    isLikelyInAppBrowser: () => false,
    sendPasswordReset: async () => {},
    signInWithApple: async () => nextSocialUser,
    signInWithEmail: async () => null,
    signInWithGoogle: async () => nextSocialUser,
    signOutFirebase: async () => {},
    subscribeFirebaseUser: (onChange: (user: unknown) => void) => {
      onChange(null);
      return () => {};
    },
  },
});

describe("PayCheckoutClient social sign-in drop-off tracking", () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    const win = new Window({ url: "https://velaforcrew.com/join/K7M9P2" });
    globalThis.window = win as unknown as typeof globalThis.window;
    globalThis.document = win.document as unknown as typeof globalThis.document;
    // Prevent happy-dom navigation errors when window.location.assign runs.
    Object.defineProperty(win.location, "assign", {
      value: () => {},
      configurable: true,
    });
  });

  afterEach(() => {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
    globalThis.fetch = originalFetch;
    nextSocialUser = null;
  });

  it("calls /api/pay-dropoff for new Apple/Google sign-ins", async () => {
    const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      fetchCalls.push({ url: String(input), init });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    nextSocialUser = {
      uid: "u1",
      email: "new.crew@example.com",
      isNewUser: true,
    };

    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?social-new=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        React.createElement(PayCheckoutClient, {
          siteOrigin: "https://velaforcrew.com",
          initialReferralCode: "K7M9P2",
        })
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const buttons = Array.from(container.querySelectorAll("button"));
    const googleBtn = buttons.find((b) =>
      (b.textContent ?? "").toLowerCase().includes("google")
    );
    assert.ok(googleBtn, "expected Google sign-in button");

    await act(async () => {
      googleBtn.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    const dropoffCall = fetchCalls.find((c) => c.url === "/api/pay-dropoff");
    assert.ok(dropoffCall, "expected POST /api/pay-dropoff for new social user");
    const headers = dropoffCall.init?.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer test-id-token");
    assert.deepEqual(JSON.parse(String(dropoffCall.init?.body ?? "{}")), {
      email: "new.crew@example.com",
    });

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("does not call /api/pay-dropoff for returning Apple/Google sign-ins", async () => {
    const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      fetchCalls.push({ url: String(input), init });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    nextSocialUser = {
      uid: "u2",
      email: "returning.crew@example.com",
      isNewUser: false,
    };

    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?social-returning=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        React.createElement(PayCheckoutClient, {
          siteOrigin: "https://velaforcrew.com",
          initialReferralCode: "K7M9P2",
        })
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const buttons = Array.from(container.querySelectorAll("button"));
    const appleBtn = buttons.find((b) =>
      (b.textContent ?? "").toLowerCase().includes("apple")
    );
    assert.ok(appleBtn, "expected Apple sign-in button");

    await act(async () => {
      appleBtn.click();
      await new Promise((resolve) => setTimeout(resolve, 10));
    });

    const dropoffCall = fetchCalls.find((c) => c.url === "/api/pay-dropoff");
    assert.equal(
      dropoffCall,
      undefined,
      "expected no /api/pay-dropoff call for returning social user"
    );

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
