import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import {
  ATTRIBUTION_STORAGE_KEY,
  ATTRIBUTION_TTL_MS,
  captureAttributionFromLocation,
  pickAttributionFromSearchParams,
  attributionToQuery,
  attributionToWaitlistColumns,
  readStoredAttribution,
  readStoredReferralPath,
  resolveReferralLaneTarget,
  writeStoredAttribution,
} from "./attribution";

describe("pay attribution", () => {
  it("picks only site pay URL keys (ignores extra params)", () => {
    const params = new URLSearchParams(
      "utm_source=qr&ref=crew42&foo=bar&utm_medium=messenger&utm_campaign=spring&referral=other"
    );
    assert.deepEqual(pickAttributionFromSearchParams(params), {
      utm_source: "qr",
      utm_medium: "messenger",
      utm_campaign: "spring",
      ref: "crew42",
    });
    assert.deepEqual(
      pickAttributionFromSearchParams(
        new URLSearchParams("utm_content=real&ref=crew")
      ),
      { utm_content: "real", ref: "crew" }
    );
  });

  it("extracts all 5 UTM params from ReadonlyURLSearchParams-like wrapper objects", () => {
    const inner = new URLSearchParams(
      "utm_source=mailerlite&utm_medium=email&utm_campaign=phase_one&utm_content=email1_launch&utm_term=2026-12-07"
    );
    const readonlyLike = {
      get: (name: string) => inner.get(name),
    };
    assert.equal(readonlyLike instanceof URLSearchParams, false);
    assert.deepEqual(pickAttributionFromSearchParams(readonlyLike), {
      utm_source: "mailerlite",
      utm_medium: "email",
      utm_campaign: "phase_one",
      utm_content: "email1_launch",
      utm_term: "2026-12-07",
    });
  });

  it("maps waitlist columns with nulls for missing tags", () => {
    assert.deepEqual(
      attributionToWaitlistColumns({ utm_source: "qr", ref: "a" }),
      {
        utm_source: "qr",
        utm_medium: null,
        utm_campaign: null,
        ref: "a",
      }
    );
    assert.deepEqual(attributionToWaitlistColumns({}), {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      ref: null,
    });
  });

  it("serializes attribution for pay page URLs", () => {
    const q = attributionToQuery({
      utm_source: "ai",
      utm_campaign: "wall",
      ref: "wall-e",
    });
    assert.equal(q, "utm_source=ai&utm_campaign=wall&ref=wall-e");
  });
});

describe("sessionStorage attribution persistence", () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    globalThis.window = originalWindow;
  });

  function setBrowserUrl(url: string) {
    const win = new Window({ url });
    globalThis.window = win as unknown as typeof globalThis.window;
    return win;
  }

  it("captures UTM and ref params from a landing page and preserves them on subsequent untagged pages", () => {
    const win = setBrowserUrl(
      "https://velaforcrew.com/research/crew-fatigue-survey-2026?utm_source=mailerlite&utm_medium=email&utm_campaign=launch&ref=crew7"
    );
    const first = captureAttributionFromLocation(win.location.search);
    assert.deepEqual(first, {
      utm_source: "mailerlite",
      utm_medium: "email",
      utm_campaign: "launch",
      ref: "crew7",
    });

    // Navigate to /pay without query params in the same session
    const second = captureAttributionFromLocation("");
    assert.deepEqual(second, {
      utm_source: "mailerlite",
      utm_medium: "email",
      utm_campaign: "launch",
      ref: "crew7",
    });
    assert.deepEqual(readStoredAttribution(), first);
  });

  it("replaces stored attribution when a new tagged URL is visited", () => {
    const win = setBrowserUrl(
      "https://velaforcrew.com/?utm_source=instagram&utm_medium=social"
    );
    captureAttributionFromLocation(win.location.search);
    const updated = captureAttributionFromLocation(
      "?utm_source=tiktok&utm_campaign=reel2"
    );
    assert.deepEqual(updated, {
      utm_source: "tiktok",
      utm_campaign: "reel2",
    });
    assert.equal(updated.utm_medium, undefined);
  });

  it("returns empty object safely when sessionStorage contains malformed JSON", () => {
    const win = setBrowserUrl("https://velaforcrew.com/pay");
    win.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, "{not-json");
    assert.deepEqual(readStoredAttribution(), {});
  });

  it("persists attribution in localStorage for 30 days and clears it after expiry", () => {
    const win = setBrowserUrl("https://velaforcrew.com/p/foundingexample?ref=FOUNDINGEXAMPLE");
    captureAttributionFromLocation(win.location.search);

    const raw = win.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    assert.ok(raw, "expected attribution to be stored in localStorage");
    const parsed = JSON.parse(raw) as { attribution: { ref?: string }; expiresAt: number };
    assert.equal(parsed.attribution.ref, "FOUNDINGEXAMPLE");
    assert.ok(parsed.expiresAt > Date.now() + ATTRIBUTION_TTL_MS - 60_000);

    // Simulate expiry past 30 days
    win.localStorage.setItem(
      ATTRIBUTION_STORAGE_KEY,
      JSON.stringify({ attribution: { ref: "FOUNDINGEXAMPLE" }, expiresAt: Date.now() - 1000 })
    );
    assert.deepEqual(readStoredAttribution(), {});
    assert.equal(win.localStorage.getItem(ATTRIBUTION_STORAGE_KEY), null);
  });

  it("keeps reading legacy un-enveloped sessionStorage values", () => {
    const win = setBrowserUrl("https://velaforcrew.com/pay");
    win.sessionStorage.setItem(
      ATTRIBUTION_STORAGE_KEY,
      JSON.stringify({ ref: "K7M9P2" })
    );
    assert.deepEqual(readStoredAttribution(), { ref: "K7M9P2" });
  });
});

describe("resolveReferralLaneTarget & referralPath persistence", () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    globalThis.window = originalWindow;
  });

  function setBrowserUrl(url: string) {
    const win = new Window({ url });
    globalThis.window = win as unknown as typeof globalThis.window;
    return win;
  }

  it("keeps organic and UTM-only visitors on Lane 1 store download links", () => {
    assert.deepEqual(resolveReferralLaneTarget("/", {}), {
      active: false,
      href: "/#download",
    });
    assert.deepEqual(
      resolveReferralLaneTarget("/how-vela-works", {
        attribution: { utm_source: "instagram" },
      }),
      { active: false, href: "/#download" }
    );
    assert.deepEqual(resolveReferralLaneTarget("/pricing", {}), {
      active: false,
      href: "#download",
    });
  });

  it("keeps visitors on /join/[code] and /p/[code] anchored to #checkout", () => {
    assert.deepEqual(resolveReferralLaneTarget("/join/K7M9P2", {}), {
      active: true,
      href: "#checkout",
      code: "K7M9P2",
    });
    assert.deepEqual(resolveReferralLaneTarget("/p/captainalex", {}), {
      active: true,
      href: "#checkout",
      code: "CAPTAINALEX",
    });
  });

  it("routes stored crew referrals back to /join/[code] across site pages", () => {
    assert.deepEqual(
      resolveReferralLaneTarget("/how-vela-works", {
        attribution: { ref: "K7M9P2" },
      }),
      { active: true, href: "/join/K7M9P2", code: "K7M9P2" }
    );
    assert.deepEqual(
      resolveReferralLaneTarget("/pricing", {
        attribution: { ref: "K7M9P2" },
      }),
      { active: true, href: "/join/K7M9P2", code: "K7M9P2" }
    );
  });

  it("preserves creator referralPath across untagged navigation", () => {
    setBrowserUrl("https://velaforcrew.com/p/alex26");
    writeStoredAttribution({ ref: "ALEX26" }, { referralPath: "/p/alex26" });

    const attribution = captureAttributionFromLocation("");
    const referralPath = readStoredReferralPath();

    assert.equal(referralPath, "/p/alex26");
    assert.deepEqual(
      resolveReferralLaneTarget("/pricing", { attribution, referralPath }),
      { active: true, href: "/p/alex26", code: "ALEX26" }
    );
  });
});
