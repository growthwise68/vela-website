import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { resetRateLimitsForTests } from "@/lib/rate-limit";
import { POST } from "./route";

function makeReq(
  body: unknown,
  opts: { ip?: string; rawBody?: string } = {}
): NextRequest {
  return new NextRequest("https://velaforcrew.com/api/visit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": opts.ip ?? "203.0.113.20",
      "user-agent": "Mozilla/5.0 Test",
    },
    body: opts.rawBody ?? JSON.stringify(body),
  });
}

describe("POST /api/visit", () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const origAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    resetRateLimitsForTests();
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://web.example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-key";
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  });

  afterEach(() => {
    if (origUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    if (origService === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = origService;
    if (origAnon === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origAnon;
    globalThis.fetch = origFetch;
  });

  it("inserts a privacy-safe visit row with hashed visitor seed and zero PII", async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? "{}")),
      });
      return new Response("", { status: 201 });
    }) as typeof fetch;

    const res = await POST(
      makeReq({
        pathway: "creator_affiliate",
        path: "/p/daniela",
        refCode: "DANIELA",
        utmSource: "ig",
        utmMedium: "social",
        utmCampaign: "launch",
        sessionSeed: "seed-123",
      })
    );
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean };
    assert.equal(json.ok, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://web.example.supabase.co/rest/v1/web_page_visits");
    assert.equal(calls[0].body.pathway, "creator_affiliate");
    assert.equal(calls[0].body.path, "/p/daniela");
    assert.equal(calls[0].body.ref_code, "DANIELA");
    assert.match(String(calls[0].body.visitor_day_hash), /^[a-f0-9]{64}$/);
    assert.equal("ip" in calls[0].body, false);
    assert.equal("email" in calls[0].body, false);
  });

  it("rejects invalid pathways without calling Supabase", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("", { status: 201 });
    }) as typeof fetch;

    const res = await POST(
      makeReq({
        pathway: "unknown_lane",
        path: "/pay",
        sessionSeed: "seed-123",
      })
    );
    assert.equal(res.status, 400);
    assert.equal(called, false);
  });

  it("skips gracefully when Supabase env vars are missing", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    const res = await POST(
      makeReq({
        pathway: "web_paid_first",
        path: "/pay",
        sessionSeed: "seed-123",
      })
    );
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean; skipped?: boolean };
    assert.equal(json.ok, false);
    assert.equal(json.skipped, true);
  });
});
