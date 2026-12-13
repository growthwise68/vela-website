import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { POST } from "./route";

const MAILERLITE_URL = "https://connect.mailerlite.com/api/subscribers";

function makeReq(body: unknown): NextRequest {
  return new NextRequest("https://velaforcrew.com/api/pay-dropoff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/pay-dropoff", () => {
  const origKey = process.env.MAILERLITE_API_KEY;
  const origGroup = process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID;
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.MAILERLITE_API_KEY = "test-ml-key";
    delete process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID;
  });

  afterEach(() => {
    if (origKey === undefined) delete process.env.MAILERLITE_API_KEY;
    else process.env.MAILERLITE_API_KEY = origKey;
    if (origGroup === undefined) delete process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID;
    else process.env.MAILERLITE_CHECKOUT_DROPOFF_GROUP_ID = origGroup;
    globalThis.fetch = origFetch;
  });

  it("adds valid email to Checkout Drop-Off group 206732791623190341", async () => {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        body: JSON.parse(String(init?.body ?? "{}")),
      });
      return new Response(JSON.stringify({ data: { id: "sub-1" } }), { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "Crew.Member@Example.com" }));
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean };
    assert.equal(json.ok, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, MAILERLITE_URL);
    assert.equal(calls[0].body.email, "crew.member@example.com");
    assert.deepEqual(calls[0].body.groups, ["206732791623190341"]);
  });

  it("returns 400 on invalid email without calling MailerLite", async () => {
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "not-an-email" }));
    assert.equal(res.status, 400);
    assert.equal(called, false);
  });

  it("skips gracefully when MAILERLITE_API_KEY is missing", async () => {
    delete process.env.MAILERLITE_API_KEY;
    let called = false;
    globalThis.fetch = (async () => {
      called = true;
      return new Response("{}", { status: 200 });
    }) as typeof fetch;

    const res = await POST(makeReq({ email: "crew@example.com" }));
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean; skipped?: boolean };
    assert.equal(json.ok, false);
    assert.equal(json.skipped, true);
    assert.equal(called, false);
  });
});
