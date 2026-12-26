import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { resetRateLimitsForTests } from "@/lib/rate-limit";
import { POST } from "./route";

const MAILERLITE_URL = "https://connect.mailerlite.com/api/subscribers";
const FIREBASE_LOOKUP_URL =
  "https://identitytoolkit.googleapis.com/v1/accounts:lookup";

function makeReq(
  body: unknown,
  opts: {
    token?: string | null;
    ip?: string;
    rawBody?: string;
  } = {}
): NextRequest {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-forwarded-for": opts.ip ?? "203.0.113.10",
  };
  if (opts.token !== null) {
    headers.Authorization = `Bearer ${opts.token ?? "test-id-token"}`;
  }
  return new NextRequest("https://velaforcrew.com/api/pay-dropoff", {
    method: "POST",
    headers,
    body: opts.rawBody ?? JSON.stringify(body),
  });
}

describe("POST /api/pay-dropoff", () => {
  const origKey = process.env.MAILERLITE_API_KEY;
  const origGroup = process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID;
  const origFbKey = process.env.FIREBASE_WEB_API_KEY;
  const origPublicFbKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    resetRateLimitsForTests();
    process.env.MAILERLITE_API_KEY = "test-ml-key";
    process.env.FIREBASE_WEB_API_KEY = "test-fb-key";
    delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    delete process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID;
  });

  afterEach(() => {
    if (origKey === undefined) delete process.env.MAILERLITE_API_KEY;
    else process.env.MAILERLITE_API_KEY = origKey;
    if (origGroup === undefined) delete process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID;
    else process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID = origGroup;
    if (origFbKey === undefined) delete process.env.FIREBASE_WEB_API_KEY;
    else process.env.FIREBASE_WEB_API_KEY = origFbKey;
    if (origPublicFbKey === undefined) delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    else process.env.NEXT_PUBLIC_FIREBASE_API_KEY = origPublicFbKey;
    globalThis.fetch = origFetch;
  });

  it("adds valid email to Checkout Drop-Off group 206732791623190341", async () => {
    const mailerLiteCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith(FIREBASE_LOOKUP_URL)) {
        return new Response(
          JSON.stringify({ users: [{ email: "crew.member@example.com" }] }),
          { status: 200 }
        );
      }
      mailerLiteCalls.push({
        url,
        body: JSON.parse(String(init?.body ?? "{}")),
      });
      return new Response(JSON.stringify({ data: { id: "sub-1" } }), { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "Crew.Member@Example.com" }));
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean };
    assert.equal(json.ok, true);
    assert.equal(mailerLiteCalls.length, 1);
    assert.equal(mailerLiteCalls[0].url, MAILERLITE_URL);
    assert.equal(mailerLiteCalls[0].body.email, "crew.member@example.com");
    assert.deepEqual(mailerLiteCalls[0].body.groups, ["206732791623190341"]);
  });

  it("returns 400 on invalid email without calling MailerLite", async () => {
    let mailerLiteCalled = false;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith(FIREBASE_LOOKUP_URL)) {
        return new Response(
          JSON.stringify({ users: [{ email: "crew.member@example.com" }] }),
          { status: 200 }
        );
      }
      mailerLiteCalled = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "not-an-email" }));
    assert.equal(res.status, 400);
    assert.equal(mailerLiteCalled, false);
  });

  it("skips gracefully when MAILERLITE_API_KEY is missing", async () => {
    delete process.env.MAILERLITE_API_KEY;
    let mailerLiteCalled = false;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith(FIREBASE_LOOKUP_URL)) {
        return new Response(
          JSON.stringify({ users: [{ email: "crew@example.com" }] }),
          { status: 200 }
        );
      }
      mailerLiteCalled = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "crew@example.com" }));
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean; skipped?: boolean };
    assert.equal(json.ok, false);
    assert.equal(json.skipped, true);
    assert.equal(mailerLiteCalled, false);
  });

  it("returns 401 when Bearer token is missing without calling MailerLite", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(
      makeReq({ email: "crew.member@example.com" }, { token: null })
    );
    assert.equal(res.status, 401);
    assert.equal(called, false);
  });

  it("returns 403 when token email does not match body email without calling MailerLite", async () => {
    let mailerLiteCalled = false;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith(FIREBASE_LOOKUP_URL)) {
        return new Response(
          JSON.stringify({ users: [{ email: "other@example.com" }] }),
          { status: 200 }
        );
      }
      mailerLiteCalled = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "crew.member@example.com" }));
    assert.equal(res.status, 403);
    assert.equal(mailerLiteCalled, false);
  });

  it("returns 413 for oversized request bodies", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const rawBody = JSON.stringify({
      email: "crew.member@example.com",
      pad: "a".repeat(4100),
    });
    const res = await POST(makeReq(null, { rawBody }));
    assert.equal(res.status, 413);
    assert.equal(called, false);
  });

  it("returns 429 on the 11th request from the same IP", async () => {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith(FIREBASE_LOOKUP_URL)) {
        return new Response(
          JSON.stringify({ users: [{ email: "crew.member@example.com" }] }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ data: { id: "sub-1" } }), { status: 200 });
    }) as typeof fetch;

    for (let i = 0; i < 10; i++) {
      const res = await POST(
        makeReq({ email: "crew.member@example.com" }, { ip: "198.51.100.5" })
      );
      assert.equal(res.status, 200);
    }

    const blocked = await POST(
      makeReq({ email: "crew.member@example.com" }, { ip: "198.51.100.5" })
    );
    assert.equal(blocked.status, 429);
  });
});
