import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { resetRateLimitsForTests } from "@/lib/rate-limit";
import { POST } from "./route";

const RESEND_URL = "https://api.resend.com/emails";
const REFERRAL_API_BASE = "https://referrals.test.example";

function makeReq(
  body: unknown,
  opts: {
    ip?: string;
    origin?: string;
    rawBody?: string;
  } = {}
): NextRequest {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-forwarded-for": opts.ip ?? "203.0.113.20",
  };
  if (opts.origin) {
    headers.origin = opts.origin;
  }
  return new NextRequest("https://velaforcrew.com/api/referral/remind", {
    method: "POST",
    headers,
    body: opts.rawBody ?? JSON.stringify(body),
  });
}

describe("POST /api/referral/remind", () => {
  const origResendKey = process.env.RESEND_API_KEY;
  const origReferralApi = process.env.VELA_REFERRAL_API_URL;
  const origPublicReferralApi = process.env.NEXT_PUBLIC_VELA_REFERRAL_API_URL;
  const origVercelEnv = process.env.VERCEL_ENV;
  const origSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    resetRateLimitsForTests();
    process.env.RESEND_API_KEY = "test-resend-key";
    process.env.VELA_REFERRAL_API_URL = REFERRAL_API_BASE;
    delete process.env.NEXT_PUBLIC_VELA_REFERRAL_API_URL;
    delete process.env.VERCEL_ENV;
    delete process.env.NEXT_PUBLIC_SITE_URL;
  });

  afterEach(() => {
    if (origResendKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = origResendKey;
    if (origReferralApi === undefined) delete process.env.VELA_REFERRAL_API_URL;
    else process.env.VELA_REFERRAL_API_URL = origReferralApi;
    if (origPublicReferralApi === undefined)
      delete process.env.NEXT_PUBLIC_VELA_REFERRAL_API_URL;
    else process.env.NEXT_PUBLIC_VELA_REFERRAL_API_URL = origPublicReferralApi;
    if (origVercelEnv === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = origVercelEnv;
    if (origSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = origSiteUrl;
    globalThis.fetch = origFetch;
  });

  it("sends reminder via Resend for a validated crew code", async () => {
    const calls: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.startsWith(`${REFERRAL_API_BASE}/validate`)) {
        return new Response(JSON.stringify({ valid: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ id: "email-1" }), { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "crew@example.com", code: "K7M9P2" }));
    assert.equal(res.status, 200);
    assert.deepEqual(calls, [
      `${REFERRAL_API_BASE}/validate?code=K7M9P2`,
      RESEND_URL,
    ]);
  });

  it("returns 400 without calling Resend or burning quota when crew code is invalid", async () => {
    let resendCalled = false;
    let validCode = false;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === RESEND_URL) {
        resendCalled = true;
        return new Response(JSON.stringify({ id: "email-ok" }), { status: 200 });
      }
      return new Response(JSON.stringify({ valid: validCode }), { status: 200 });
    }) as typeof fetch;

    const badRes = await POST(makeReq({ email: "crew@example.com", code: "K7M9P2" }));
    assert.equal(badRes.status, 400);
    assert.equal(resendCalled, false);

    validCode = true;
    const retryRes = await POST(makeReq({ email: "crew@example.com", code: "K7M9P2" }));
    assert.equal(retryRes.status, 200);
    assert.equal(resendCalled, true);
  });

  it("returns 403 in production for disallowed Origin without calling Resend", async () => {
    process.env.VERCEL_ENV = "production";
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(
      makeReq(
        { email: "crew@example.com", code: "K7M9P2" },
        { origin: "https://evil.example" }
      )
    );
    assert.equal(res.status, 403);
    assert.equal(called, false);
  });

  it("rate limits 2nd send to same email and 4th send from same IP", async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      if (String(input).startsWith(`${REFERRAL_API_BASE}/validate`)) {
        return new Response(JSON.stringify({ valid: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ id: "email-ok" }), { status: 200 });
    }) as typeof fetch;

    const first = await POST(
      makeReq(
        { email: "same@example.com", code: "K7M9P2" },
        { ip: "198.51.100.1" }
      )
    );
    assert.equal(first.status, 200);

    const secondSameEmail = await POST(
      makeReq(
        { email: "SAME@example.com", code: "K7M9P2" },
        { ip: "198.51.100.2" }
      )
    );
    assert.equal(secondSameEmail.status, 429);

    const secondSameIp = await POST(
      makeReq(
        { email: "two@example.com", code: "K7M9P2" },
        { ip: "198.51.100.1" }
      )
    );
    assert.equal(secondSameIp.status, 200);

    const thirdSameIp = await POST(
      makeReq(
        { email: "three@example.com", code: "K7M9P2" },
        { ip: "198.51.100.1" }
      )
    );
    assert.equal(thirdSameIp.status, 200);

    const fourthSameIp = await POST(
      makeReq(
        { email: "four@example.com", code: "K7M9P2" },
        { ip: "198.51.100.1" }
      )
    );
    assert.equal(fourthSameIp.status, 429);
  });

  it("sends creator partner reminder via Resend without VELA_REFERRAL_API_URL", async () => {
    delete process.env.VELA_REFERRAL_API_URL;
    let sentPayload: { subject?: string; text?: string } | null = null;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      assert.equal(String(input), RESEND_URL);
      sentPayload = JSON.parse(String(init?.body ?? "{}")) as {
        subject?: string;
        text?: string;
      };
      return new Response(JSON.stringify({ id: "email-creator-1" }), {
        status: 200,
      });
    }) as typeof fetch;

    const res = await POST(
      makeReq({
        email: "crew@example.com",
        code: "FOUNDINGEXAMPLE",
        kind: "creator",
      })
    );
    assert.equal(res.status, 200);
    assert.ok(sentPayload);
    assert.match(
      (sentPayload as { text?: string }).text ?? "",
      /https:\/\/velaforcrew\.com\/p\/foundingexample/
    );
  });

  it("returns 400 without calling Resend or burning quota for unknown creator code", async () => {
    delete process.env.VELA_REFERRAL_API_URL;
    let resendCalled = false;
    globalThis.fetch = (async () => {
      resendCalled = true;
      return new Response(JSON.stringify({ id: "email-ok" }), { status: 200 });
    }) as typeof fetch;

    const badRes = await POST(
      makeReq({
        email: "crew@example.com",
        code: "UNKNOWNPARTNER",
        kind: "creator",
      })
    );
    assert.equal(badRes.status, 400);
    assert.equal(resendCalled, false);

    const retryRes = await POST(
      makeReq({
        email: "crew@example.com",
        code: "FOUNDINGEXAMPLE",
        kind: "creator",
      })
    );
    assert.equal(retryRes.status, 200);
    assert.equal(resendCalled, true);
  });
});
