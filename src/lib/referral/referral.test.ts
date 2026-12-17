import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import {
  buildJoinUrl,
  buildWhatsAppShareUrl,
  normalizeReferralCode,
  WALLET_CONFIG,
} from "./code";
import { buildReferralCheckoutUrl } from "../pay/checkout-url";
import { POST as remindPost } from "../../app/api/referral/remind/route";
import { GET as appleWalletGet } from "../../app/api/referral/wallet/apple/route";
import { GET as googleWalletGet } from "../../app/api/referral/wallet/google/route";

describe("referral code helpers", () => {
  it("normalizes 6-char unambiguous codes and rejects ambiguous characters", () => {
    assert.equal(normalizeReferralCode(" k7m-9p2 "), "K7M9P2");
    assert.equal(normalizeReferralCode("K7M0P2"), null);
    assert.equal(normalizeReferralCode("K7MOP2"), null);
    assert.equal(normalizeReferralCode("K7M1P2"), null);
    assert.equal(normalizeReferralCode("K7MIP2"), null);
    assert.equal(normalizeReferralCode("ABC"), null);
  });

  it("builds /join/CODE and WhatsApp share URLs", () => {
    assert.equal(buildJoinUrl("K7M9P2"), "https://velaforcrew.com/join/K7M9P2");
    const wa = buildWhatsAppShareUrl("K7M9P2");
    assert.ok(wa.startsWith("https://wa.me/?text="));
    assert.ok(decodeURIComponent(wa).includes("https://velaforcrew.com/join/K7M9P2"));
  });

  it("exposes configured Apple and Google Wallet IDs", () => {
    assert.equal(WALLET_CONFIG.applePassTypeId, "pass.com.velaforcrew.vela.invite");
    assert.equal(WALLET_CONFIG.googleIssuerId, "3388000000023254704");
  });
});

describe("buildReferralCheckoutUrl", () => {
  it("routes valid 6-char referral codes to the 30-day trial Web Purchase Link", () => {
    const url = buildReferralCheckoutUrl(
      { ref: "k7m9p2" },
      { appUserId: "uid-123", email: "crew@example.com" }
    );
    const parsed = new URL(url);
    assert.equal(parsed.origin, "https://pay.rev.cat");
    assert.ok(parsed.pathname.startsWith("/ftulroaepgrgnadt/uid-123"));
    assert.equal(parsed.searchParams.get("utm_content"), "K7M9P2");
    assert.equal(parsed.searchParams.get("email"), "crew@example.com");
  });

  it("falls back when referral code is missing or invalid", () => {
    const url = buildReferralCheckoutUrl({ ref: "BAD0" });
    assert.equal(url, "");
  });
});

describe("referral API routes", () => {
  it("/api/referral/remind rejects invalid email or code and fails closed when unconfigured", async () => {
    const badReq = new NextRequest("https://velaforcrew.com/api/referral/remind", {
      method: "POST",
      body: JSON.stringify({ email: "not-an-email", code: "K7M9P2" }),
    });
    const badRes = await remindPost(badReq);
    assert.equal(badRes.status, 400);

    const validReq = new NextRequest("https://velaforcrew.com/api/referral/remind", {
      method: "POST",
      body: JSON.stringify({ email: "crew@example.com", code: "K7M9P2" }),
    });
    const validRes = await remindPost(validReq);
    assert.equal(validRes.status, 503);
    assert.deepEqual(await validRes.json(), { error: "email_unconfigured" });
  });

  it("Wallet routes validate code and fail closed when signing certs are unconfigured", async () => {
    const badApple = await appleWalletGet(
      new NextRequest("https://velaforcrew.com/api/referral/wallet/apple?code=0000")
    );
    assert.equal(badApple.status, 400);

    const appleRes = await appleWalletGet(
      new NextRequest("https://velaforcrew.com/api/referral/wallet/apple?code=K7M9P2")
    );
    assert.equal(appleRes.status, 503);
    const appleBody = (await appleRes.json()) as { passTypeId?: string };
    assert.equal(appleBody.passTypeId, "pass.com.velaforcrew.vela.invite");

    const googleRes = await googleWalletGet(
      new NextRequest("https://velaforcrew.com/api/referral/wallet/google?code=K7M9P2")
    );
    assert.equal(googleRes.status, 503);
    const googleBody = (await googleRes.json()) as { issuerId?: string };
    assert.equal(googleBody.issuerId, "3388000000023254704");
  });
});
