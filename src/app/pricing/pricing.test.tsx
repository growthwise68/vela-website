import { describe, it, mock, afterEach } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";

mock.module("@/components/FullBleed", {
  namedExports: {
    FullBleed: ({ children }: { children?: React.ReactNode }) =>
      React.createElement("div", null, children),
  },
});

mock.module("next/link", {
  defaultExport: ({ href, children }: { href: string; children?: React.ReactNode }) =>
    React.createElement("a", { href }, children),
});

describe("pricing page", () => {
  it("renders corrected prices, savings, equivalents, and metadata", async () => {
    const { default: PricingPage, generateMetadata } = await import("./page");
    const metadata = await generateMetadata();
    const html = renderToStaticMarkup(React.createElement(PricingPage));
    for (const text of [
      "$14.99", "$149.99", "$99.99",
      "$12.50/month, billed yearly", "$8.33/month, billed yearly",
      "$50.00 (33%) less than Core Annual, every year",
      "44% less than paying monthly",
      "Save $29.89 a year versus monthly (about 17%)",
    ]) {
      assert.ok(html.includes(text), `Missing pricing copy: ${text}`);
    }
    assert.doesNotMatch(html, /139\.99|11\.67|39\.89|\$40 less/);
    assert.match(String(metadata.description), /\$149\.99\/year/);
    assert.doesNotMatch(String(metadata.description), /139\.99/);
  });

  it("preserves trial, billing disclosures, and all three signup destinations", async () => {
    const { default: PricingPage } = await import("./page");
    const html = renderToStaticMarkup(React.createElement(PricingPage));
    assert.equal((html.match(/href="\/subscribe"/g) ?? []).length, 3);
    assert.equal((html.match(/>14 days free</g) ?? []).length, 3);
    assert.match(html, /lock in \$99\.99\/year for as long as you stay subscribed\./);
    assert.match(html, /sales tax or VAT may be added at checkout/);
    assert.match(html, /Subscriptions renew automatically until cancelled/);
  });

  it("renders Free 1 Full Trip starter card with store links for organic visitors", async () => {
    const { default: PricingPage } = await import("./page");
    const html = renderToStaticMarkup(React.createElement(PricingPage));
    assert.match(html, /Free — 1 Full Trip/);
    assert.match(html, /No card needed/);
    assert.match(html, /apps\.apple\.com/);
    assert.match(html, /play\.google\.com/);
  });
});

describe("PricingStarterCard two-lane behavior", () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  afterEach(() => {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
  });

  it("swaps to 30-day referral banner when referral attribution is stored", async () => {
    const browserWindow = new Window({ url: "https://velaforcrew.com/pricing" });
    globalThis.window = browserWindow as unknown as typeof globalThis.window;
    globalThis.document =
      browserWindow.document as unknown as typeof globalThis.document;

    const { writeStoredAttribution } = await import("@/lib/pay/attribution");
    writeStoredAttribution({ ref: "K7M9P2" }, { referralPath: "/join/K7M9P2" });

    const { PricingStarterCard } = await import(
      `@/components/pricing/PricingStarterCard.tsx?ref=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(React.createElement(PricingStarterCard));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const banner = container.querySelector(
      '[data-testid="pricing-referral-active-banner"]'
    );
    assert.ok(banner);
    assert.match(banner.textContent ?? "", /Claim 30 days free/);
    assert.match(container.innerHTML, /href="\/join\/K7M9P2"/);
    assert.equal(
      container.querySelector('[data-testid="pricing-free-starter-card"]'),
      null
    );

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("swaps Core plan pills to 30 days free when referral attribution is stored", async () => {
    const browserWindow = new Window({ url: "https://velaforcrew.com/pricing" });
    globalThis.window = browserWindow as unknown as typeof globalThis.window;
    globalThis.document =
      browserWindow.document as unknown as typeof globalThis.document;

    const { writeStoredAttribution } = await import("@/lib/pay/attribution");
    writeStoredAttribution({ ref: "K7M9P2" }, { referralPath: "/join/K7M9P2" });

    const { PricingCorePlans } = await import(
      `@/components/pricing/PricingCorePlans.tsx?ref=${Date.now()}`
    );

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(
        React.createElement(PricingCorePlans, {
          foundingActive: true,
          plans: [
            {
              id: "monthly",
              label: "Core — Monthly",
              price: "$14.99",
              period: "/ month",
              pill: "14 days free",
              features: ["Full roster integration"],
              cta: "Start free trial",
              style: "outline",
              order: "order-1",
            },
          ],
        })
      );
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    const pill = container.querySelector(
      '[data-testid="pricing-plan-pill-monthly"]'
    );
    assert.equal(pill?.textContent?.trim(), "30 days free");

    await act(async () => {
      root.unmount();
    });
    container.remove();
  });
});
