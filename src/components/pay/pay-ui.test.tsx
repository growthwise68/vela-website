import { describe, it, mock, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";

let mockSearchParams: URLSearchParams | { get(name: string): string | null } =
  new URLSearchParams();
let mockIosStoreUrl = "";
let mockAndroidStoreUrl = "";

mock.module("next/navigation", {
  namedExports: {
    useSearchParams: () => mockSearchParams,
  },
});

mock.module("@/lib/pay/config", {
  namedExports: {
    PAY_PAGE_PATH: "/pay",
    RC_WEB_PURCHASE_URL: "",
    get IOS_APP_STORE_URL() {
      return mockIosStoreUrl;
    },
    get ANDROID_PLAY_STORE_URL() {
      return mockAndroidStoreUrl;
    },
    VELA_OPEN_APP_URL: "vela://open",
    ATTRIBUTION_PARAM_KEYS: [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "ref",
    ],
  },
});

let mockWebPurchaseUrl = "";
const mockBuildRevenueCatCheckoutUrl = (
  attribution: Record<string, string | undefined> = {}
) => {
  if (!mockWebPurchaseUrl) return "";
  const url = new URL(mockWebPurchaseUrl);
  if (attribution.utm_source) url.searchParams.set("utm_source", attribution.utm_source);
  if (attribution.utm_medium) url.searchParams.set("utm_medium", attribution.utm_medium);
  if (attribution.utm_campaign) url.searchParams.set("utm_campaign", attribution.utm_campaign);
  if (attribution.utm_term) url.searchParams.set("utm_term", attribution.utm_term);
  if (attribution.utm_content) {
    url.searchParams.set("utm_content", attribution.utm_content);
  } else if (attribution.ref) {
    url.searchParams.set("utm_content", attribution.ref);
  }
  return url.toString();
};
mock.module("@/lib/pay/checkout-url", {
  namedExports: {
    buildRevenueCatCheckoutUrl: mockBuildRevenueCatCheckoutUrl,
    buildReferralCheckoutUrl: mockBuildRevenueCatCheckoutUrl,
  },
});

mock.module("@/components/pay/ReferralSharePanel", {
  namedExports: {
    ReferralSharePanel: () => null,
  },
});

const INSTALL_EMAIL_SENTENCE =
  "If the app is not installed yet, install it, then open the purchase confirmation email from RevenueCat.";

const FAIL_OPEN_REPORTS_URL =
  "https://zajrtrwhqjsyfyskyftp.supabase.co/rest/v1/fail_open_reports";

const TEST_TOKEN =
  "eyJhbGciOiJIUzI1NiJ9.eyJ0ZXN0IjoicjVxIn0.c2lnbmF0dXJl";

const TEST_TOKEN_SEGMENTS = [
  "eyJhbGciOiJIUzI1NiJ9",
  "eyJ0ZXN0IjoicjVxIn0",
  "c2lnbmF0dXJl",
];

function w5PageUrlFixture(): string {
  const redeem =
    "rc-bed9aa89d1://redeem_web_purchase?redemption_token=" + TEST_TOKEN;
  return (
    "https://preview.example/pay/success?redeem_url=" +
    encodeURIComponent(redeem) +
    "&app_user_id=user-1"
  );
}

function setupBrowserDom(pageUrl: string): void {
  const browserWindow = new Window({ url: pageUrl });
  globalThis.window = browserWindow as unknown as typeof globalThis.window;
  globalThis.document =
    browserWindow.document as unknown as typeof globalThis.document;
}

function assertBodyOmitsJwtSegments(serialized: string): void {
  for (const segment of TEST_TOKEN_SEGMENTS) {
    assert.equal(
      serialized.includes(segment),
      false,
      `body must not contain JWT segment ${segment}`
    );
  }
  assert.equal(serialized.includes(TEST_TOKEN), false);
}

describe("PaySuccessActions markup", () => {
  beforeEach(() => {
    mockIosStoreUrl = "";
    mockAndroidStoreUrl = "";
    delete process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY;
  });

  it("W1 — live RC success shape with sibling app_user_id", async () => {
    const redeem =
      "rc-c809f0a40e://redeem_web_purchase?redemption_token=rc_test_token_value";
    mockSearchParams = new URLSearchParams([
      ["redeem_url", redeem],
      ["app_user_id", "user-1"],
    ]);
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w1=${Date.now()}`
    );
    const html = renderToStaticMarkup(<PaySuccessActions />);
    assert.match(
      html,
      new RegExp(`href="${redeem.replace(/\?/g, "\\?")}"`)
    );
    assert.doesNotMatch(html, /app_user_id/);
  });

  it("W2 — missing, wrong-scheme, or unparseable redeem_url falls back with full UI", async () => {
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w2=${Date.now()}`
    );

    const cases = [
      new URLSearchParams(),
      new URLSearchParams({
        redeem_url: "https://example.com/not-rc",
      }),
      new URLSearchParams({ redeem_url: "not-a-url" }),
      new URLSearchParams({
        redeem_url:
          "rc-bed9aa89d1://redeem_web_purchase?redemption_token=sandbox_token",
      }),
    ];

    for (const params of cases) {
      mockSearchParams = params;
      const html = renderToStaticMarkup(<PaySuccessActions />);
      assert.match(html, /href="vela:\/\/open"/);
      assert.match(html, /data-testid="pay-success-actions"/);
      assert.match(html, /data-testid="open-vela-cta"/);
      assert.match(html, new RegExp(INSTALL_EMAIL_SENTENCE));
    }
  });

  it("W3 — store badges hidden when env URLs empty; install sentence present", async () => {
    mockIosStoreUrl = "";
    mockAndroidStoreUrl = "";
    mockSearchParams = new URLSearchParams();
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w3=${Date.now()}`
    );
    const html = renderToStaticMarkup(<PaySuccessActions />);
    assert.doesNotMatch(html, /data-testid="ios-download-cta"/);
    assert.doesNotMatch(html, /data-testid="android-download-cta"/);
    assert.match(html, new RegExp(INSTALL_EMAIL_SENTENCE));
  });

  it("W4 — existing success hooks still present", async () => {
    mockSearchParams = new URLSearchParams();
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w4=${Date.now()}`
    );
    const html = renderToStaticMarkup(<PaySuccessActions />);
    assert.match(html, /data-testid="pay-success-actions"/);
    assert.match(html, /data-testid="open-vela-cta"/);
    assert.match(html, /Open Véla/);
  });

  it("W6 — live RC scheme redeem_url uses raw link and does not call fetch", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: unknown[] = [];
    globalThis.fetch = (async (...args: unknown[]) => {
      fetchCalls.push(args);
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    setupBrowserDom("https://preview.example/pay/success");

    const redeem =
      "rc-c809f0a40e://redeem_web_purchase?redemption_token=live_rc_test_token";
    mockSearchParams = new URLSearchParams({ redeem_url: redeem });

    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w6=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PaySuccessActions />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const html = container.innerHTML;
    assert.match(
      html,
      new RegExp(`href="${redeem.replace(/\?/g, "\\?")}"`)
    );
    assert.equal(fetchCalls.length, 0);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("W6b — upper-case live RC scheme redeem_url is accepted", async () => {
    const redeem =
      "RC-C809F0A40E://redeem_web_purchase?redemption_token=live_upper_case";
    mockSearchParams = new URLSearchParams({ redeem_url: redeem });
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w6b=${Date.now()}`
    );
    const html = renderToStaticMarkup(<PaySuccessActions />);
    assert.match(
      html,
      new RegExp(`href="${redeem.replace(/\?/g, "\\?")}"`)
    );
  });

  it("W7 — unknown rc-* scheme is invalid_shape and reported", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const pageUrl = w5PageUrlFixture();
    const fetchCalls: { url: string; init: RequestInit }[] = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      fetchCalls.push({
        url: String(url),
        init: init ?? {},
      });
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    const { sendPaySuccessRedeemUrlFault } = await import(
      `./PaySuccessActions.tsx?w7=${Date.now()}`
    );

    await sendPaySuccessRedeemUrlFault({
      raw: "rc-ffffffffff://redeem_web_purchase?redemption_token=x",
      appUserId: "user-1",
      pageUrl,
    });

    assert.equal(fetchCalls.length, 1);
    const body = JSON.parse(String(fetchCalls[0].init.body)) as {
      observed: { reason: string; redeem_url_truncated: string };
    };
    assert.equal(body.observed.reason, "invalid_shape");
    assert.match(body.observed.redeem_url_truncated, /\[redacted\]/);
  });
});

describe("sendPaySuccessRedeemUrlFault (W5)", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("W5 — fail-open report contract and redaction", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const pageUrl = w5PageUrlFixture();
    const fetchCalls: { url: string; init: RequestInit }[] = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      fetchCalls.push({
        url: String(url),
        init: init ?? {},
      });
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    const { sendPaySuccessRedeemUrlFault } = await import(
      `./PaySuccessActions.tsx?w5=${Date.now()}`
    );

    await sendPaySuccessRedeemUrlFault({
      raw: null,
      appUserId: "user-1",
      pageUrl,
    });
    await sendPaySuccessRedeemUrlFault({
      raw: "not-a-url",
      appUserId: "user-1",
      pageUrl,
    });
    await sendPaySuccessRedeemUrlFault({
      raw: `rc-bed9aa89d1://wronghost?redemption_token=${TEST_TOKEN}`,
      appUserId: "user-1",
      pageUrl,
    });

    assert.equal(fetchCalls.length, 3);
    const expectedPageUrl =
      "https://preview.example/pay/success?app_user_id=user-1";

    const reasons: string[] = [];
    for (const call of fetchCalls) {
      assert.equal(call.url, FAIL_OPEN_REPORTS_URL);
      const headers = call.init.headers as Record<string, string>;
      assert.equal(headers.apikey, "fake-anon-key");
      assert.equal(headers.Authorization, "Bearer fake-anon-key");
      assert.equal(headers["Content-Type"], "application/json");
      assert.equal(headers.Prefer, "return=minimal");

      const bodyText = String(call.init.body);
      assertBodyOmitsJwtSegments(bodyText);
      const body = JSON.parse(bodyText) as {
        check_id: string;
        work_state: string;
        result: string;
        observed: {
          reason: string;
          redeem_url_truncated: string;
          page_url: string;
        };
      };
      assert.equal(body.check_id, "pay_success_redeem_url");
      assert.equal(body.work_state, "continued");
      assert.equal(body.result, "invalid");
      assert.equal(body.observed.page_url, expectedPageUrl);
      reasons.push(body.observed.reason);
      assertBodyOmitsJwtSegments(body.observed.redeem_url_truncated);
      assertBodyOmitsJwtSegments(body.observed.page_url);
    }

    assert.deepEqual(reasons, ["missing", "unparseable", "invalid_shape"]);

    const invalidBody = JSON.parse(String(fetchCalls[2].init.body)) as {
      observed: { redeem_url_truncated: string };
    };
    assert.match(invalidBody.observed.redeem_url_truncated, /\[redacted\]/);

    const missingBody = JSON.parse(String(fetchCalls[0].init.body)) as {
      observed: { redeem_url_truncated: string };
    };
    assert.equal(missingBody.observed.redeem_url_truncated, "");
  });

  it("W5 — empty anon key does not call fetch", async () => {
    const fetchCalls: unknown[] = [];
    globalThis.fetch = (async (...args: unknown[]) => {
      fetchCalls.push(args);
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    const { sendPaySuccessRedeemUrlFault } = await import(
      `./PaySuccessActions.tsx?w5-empty=${Date.now()}`
    );

    await sendPaySuccessRedeemUrlFault({
      raw: null,
      appUserId: "user-1",
      pageUrl: w5PageUrlFixture(),
    });

    assert.equal(fetchCalls.length, 0);
  });

  it("W5 — valid live redeem URL does not POST (sendPaySuccessRedeemUrlFault)", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: unknown[] = [];
    globalThis.fetch = (async (...args: unknown[]) => {
      fetchCalls.push(args);
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    const redeem =
      "rc-c809f0a40e://redeem_web_purchase?redemption_token=valid_token";
    const { sendPaySuccessRedeemUrlFault } = await import(
      `./PaySuccessActions.tsx?w5-valid-fn=${Date.now()}`
    );

    await sendPaySuccessRedeemUrlFault({
      raw: redeem,
      appUserId: "user-1",
      pageUrl: w5PageUrlFixture(),
    });

    assert.equal(fetchCalls.length, 0);
  });

  it("W5 — sandbox redeem URL on live success is invalid_shape and POSTs", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: { url: string; init: RequestInit }[] = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      fetchCalls.push({
        url: String(url),
        init: init ?? {},
      });
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    const sandboxRedeem =
      "rc-bed9aa89d1://redeem_web_purchase?redemption_token=sandbox_only";
    const { sendPaySuccessRedeemUrlFault } = await import(
      `./PaySuccessActions.tsx?w5-sandbox-reject=${Date.now()}`
    );

    await sendPaySuccessRedeemUrlFault({
      raw: sandboxRedeem,
      appUserId: "user-1",
      pageUrl: w5PageUrlFixture(),
    });

    assert.equal(fetchCalls.length, 1);
    const body = JSON.parse(String(fetchCalls[0].init.body)) as {
      observed: { reason: string };
    };
    assert.equal(body.observed.reason, "invalid_shape");
  });

  it("W5 — valid live redeem URL client path runs useEffect without fetch", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: unknown[] = [];
    globalThis.fetch = (async (...args: unknown[]) => {
      fetchCalls.push(args);
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    setupBrowserDom("https://preview.example/pay/success");

    const redeem =
      "rc-c809f0a40e://redeem_web_purchase?redemption_token=valid_token";
    mockSearchParams = new URLSearchParams({ redeem_url: redeem });

    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w5-valid-client=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PaySuccessActions />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    assert.equal(fetchCalls.length, 0);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("W5 — bare /pay/success (no redeem_url, no app_user_id) runs useEffect without fetch", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: unknown[] = [];
    globalThis.fetch = (async (...args: unknown[]) => {
      fetchCalls.push(args);
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    setupBrowserDom("https://preview.example/pay/success");
    mockSearchParams = new URLSearchParams();

    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w5-bare-visit=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PaySuccessActions />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    assert.equal(fetchCalls.length, 0);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("W5 — anonymous app_user_id without redeem_url still POSTs missing fault", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: Array<{ input: string; init: RequestInit }> = [];
    globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
      fetchCalls.push({ input: String(input), init: init ?? {} });
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    setupBrowserDom(
      "https://preview.example/pay/success?app_user_id=%24RCAnonymousID%3Aabc"
    );
    mockSearchParams = new URLSearchParams({
      app_user_id: "$RCAnonymousID:abc",
    });

    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?w5-anon-missing=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PaySuccessActions />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    assert.equal(fetchCalls.length, 1);
    const body = JSON.parse(String(fetchCalls[0].init.body)) as {
      check_id: string;
      observed: { reason: string; app_user_id?: string };
    };
    assert.equal(body.check_id, "pay_success_redeem_url");
    assert.equal(body.observed.reason, "missing");
    assert.equal(body.observed.app_user_id, "$RCAnonymousID:abc");

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("renders 30-day referral pill, Change button, and 30-day copy when referral code is active", async () => {
    mockWebPurchaseUrl = "https://pay.rev.cat/example/";
    setupBrowserDom("https://velaforcrew.com/pay");

    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?ref-mode=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <PayCheckoutClient
          siteOrigin="https://velaforcrew.com"
          initialReferralCode="K7M9P2"
          showReferralCodeInput={true}
        />
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const pill = container.querySelector('[data-testid="referral-code-applied-pill"]');
    assert.ok(pill);
    assert.match(pill.textContent ?? "", /30-day free trial applied · Code K7M9P2/);
    assert.ok(container.querySelector('[data-testid="referral-code-change-btn"]'));
    assert.match(container.textContent ?? "", /30-day free trial starts/);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});

describe("PayCheckoutClient markup", () => {
  it("shows Not available yet when the web purchase URL is missing", async () => {
    mockWebPurchaseUrl = "";
    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?missing-purchase=${Date.now()}`
    );
    const html = renderToStaticMarkup(
      <PayCheckoutClient siteOrigin="https://velaforcrew.com" />
    );
    assert.match(html, /data-testid="pay-not-available"/);
    assert.match(html, /Not available yet/);
    assert.doesNotMatch(html, /NEXT_PUBLIC_/);
    assert.doesNotMatch(html, /pay-checkout-cta/);
  });

  it("renders checkout when the web purchase URL is set and store URLs are blank", async () => {
    mockWebPurchaseUrl = "https://pay.rev.cat/sandbox/example/wpl";
    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?purchase-set=${Date.now()}`
    );
    const html = renderToStaticMarkup(
      <PayCheckoutClient siteOrigin="https://velaforcrew.com" />
    );
    assert.match(html, /data-testid="pay-checkout-cta"/);
    assert.doesNotMatch(html, /Not available yet/);
  });

  it("forwards sessionStorage UTM and ref params onto checkout CTA when /pay has no query params", async () => {
    mockWebPurchaseUrl = "https://pay.rev.cat/sandbox/example/wpl";
    mockSearchParams = new URLSearchParams();
    setupBrowserDom("https://velaforcrew.com/pay");

    const { captureAttributionFromLocation } = await import(
      "@/lib/pay/attribution"
    );
    captureAttributionFromLocation(
      "?utm_source=referral&utm_medium=share&utm_campaign=crew_invite&ref=crew42"
    );

    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?stored-utm=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PayCheckoutClient siteOrigin="https://velaforcrew.com" />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const cta = container.querySelector('[data-testid="pay-checkout-cta"]');
    assert.ok(cta);
    const href = cta.getAttribute("href") ?? "";
    const parsed = new URL(href);
    assert.equal(parsed.searchParams.get("utm_source"), "referral");
    assert.equal(parsed.searchParams.get("utm_medium"), "share");
    assert.equal(parsed.searchParams.get("utm_campaign"), "crew_invite");
    assert.equal(parsed.searchParams.get("utm_content"), "crew42");

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("forwards all 5 UTM params from ReadonlyURLSearchParams-like searchParams onto checkout CTA", async () => {
    mockWebPurchaseUrl = "https://pay.rev.cat/sandbox/example/wpl";
    const inner = new URLSearchParams(
      "utm_source=mailerlite&utm_medium=email&utm_campaign=phase_one&utm_content=email1_launch&utm_term=2026-12-07"
    );
    mockSearchParams = { get: (name: string) => inner.get(name) };
    setupBrowserDom("https://velaforcrew.com/pay?" + inner.toString());

    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?readonly-utm=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PayCheckoutClient siteOrigin="https://velaforcrew.com" />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const cta = container.querySelector('[data-testid="pay-checkout-cta"]');
    assert.ok(cta);
    const href = cta.getAttribute("href") ?? "";
    const parsed = new URL(href);
    assert.equal(parsed.searchParams.get("utm_source"), "mailerlite");
    assert.equal(parsed.searchParams.get("utm_medium"), "email");
    assert.equal(parsed.searchParams.get("utm_campaign"), "phase_one");
    assert.equal(parsed.searchParams.get("utm_content"), "email1_launch");
    assert.equal(parsed.searchParams.get("utm_term"), "2026-12-07");

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("renders 30-day referral pill, Change button, and 30-day copy when referral code is active", async () => {
    mockWebPurchaseUrl = "https://pay.rev.cat/example/";
    setupBrowserDom("https://velaforcrew.com/pay");

    const { PayCheckoutClient } = await import(
      `./PayCheckoutClient.tsx?ref-mode=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        <PayCheckoutClient
          siteOrigin="https://velaforcrew.com"
          initialReferralCode="K7M9P2"
          showReferralCodeInput={true}
        />
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const pill = container.querySelector('[data-testid="referral-code-applied-pill"]');
    assert.ok(pill);
    assert.match(pill.textContent ?? "", /30-day free trial applied · Code K7M9P2/);
    assert.ok(container.querySelector('[data-testid="referral-code-change-btn"]'));
    assert.match(container.textContent ?? "", /30-day free trial starts/);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});

describe("PaySuccessActions identified buyer & auth helpers", () => {
  beforeEach(() => {
    mockIosStoreUrl = "";
    mockAndroidStoreUrl = "";
    delete process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY;
  });

  it("treats identified app_user_id without redeem_url as confirmed activation and does not POST", async () => {
    process.env.NEXT_PUBLIC_VELA_FAIL_OPEN_SUPABASE_ANON_KEY = "fake-anon-key";
    const fetchCalls: unknown[] = [];
    globalThis.fetch = (async (...args: unknown[]) => {
      fetchCalls.push(args);
      return new Response(null, { status: 201 });
    }) as typeof fetch;

    setupBrowserDom("https://preview.example/pay/success?app_user_id=user_abc123");
    mockSearchParams = new URLSearchParams({ app_user_id: "user_abc123" });

    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?identified=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(<PaySuccessActions />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const html = container.innerHTML;
    assert.match(html, /Payment received/);
    assert.match(html, /You['’]re in/);
    assert.match(html, /sign in with the email and password you just created/);
    assert.equal(fetchCalls.length, 0);

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("renders App Store and Google Play download CTAs prominently for identified buyer when store URLs are set", async () => {
    mockIosStoreUrl = "https://apps.apple.com/app/id6790456841";
    mockAndroidStoreUrl =
      "https://play.google.com/store/apps/details?id=com.velaforcrew.vela";
    mockSearchParams = new URLSearchParams({ app_user_id: "user_abc123" });
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?identified-stores=${Date.now()}`
    );
    const html = renderToStaticMarkup(<PaySuccessActions />);
    assert.match(html, /data-testid="ios-download-cta"/);
    assert.match(html, /https:\/\/apps\.apple\.com\/app\/id6790456841/);
    assert.match(html, /data-testid="android-download-cta"/);
    assert.match(
      html,
      /https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.velaforcrew\.vela/
    );
    assert.match(html, /data-testid="open-vela-cta"/);
  });

  it("treats anonymous $RCAnonymousID without redeem_url as missing activation link", async () => {
    mockSearchParams = new URLSearchParams({
      app_user_id: "$RCAnonymousID:abc123",
    });
    const { PaySuccessActions } = await import(
      `./PaySuccessActions.tsx?anon=${Date.now()}`
    );
    const html = renderToStaticMarkup(<PaySuccessActions />);
    assert.match(html, /Activation link missing/);
    assert.match(html, /Finish activating VÉLA Core/);
  });

  it("detects social/messaging in-app browsers vs standard browsers", async () => {
    const { isLikelyInAppBrowser } = await import(
      `@/lib/pay/firebase-auth?ua=${Date.now()}`
    );
    assert.equal(
      isLikelyInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Instagram 302.0"
      ),
      true
    );
    assert.equal(
      isLikelyInAppBrowser("Mozilla/5.0 FBAN/FBIOS;FBAV/440.0.0"),
      true
    );
    assert.equal(
      isLikelyInAppBrowser("Mozilla/5.0 BytedanceWebview/d8a21c6 TikTok"),
      true
    );
    assert.equal(
      isLikelyInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1"
      ),
      false
    );
  });

  it("maps Firebase auth error codes to friendly messages", async () => {
    const { friendlyAuthErrorMessage, isEmailAlreadyInUseError } = await import(
      `@/lib/pay/firebase-auth?err=${Date.now()}`
    );
    const emailInUse = Object.assign(new Error("Firebase: email in use"), {
      code: "auth/email-already-in-use",
    });
    assert.equal(isEmailAlreadyInUseError(emailInUse), true);
    assert.match(
      friendlyAuthErrorMessage(emailInUse),
      /already has a VÉLA account/
    );

    assert.match(
      friendlyAuthErrorMessage({ code: "auth/popup-blocked" }),
      /blocked the sign-in popup/
    );
    assert.match(
      friendlyAuthErrorMessage({ code: "auth/operation-not-allowed" }),
      /not enabled yet/
    );
    assert.equal(isEmailAlreadyInUseError({ code: "auth/popup-blocked" }), false);
  });
});
