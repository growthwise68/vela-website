import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { NextRequest } from "next/server";
import { POST } from "./route";

const MAILERLITE_URL = "https://connect.mailerlite.com/api/subscribers";

type FetchCall = { url: string; init?: RequestInit };

describe("POST /api/survey/waitlist", () => {
  const origFetch = globalThis.fetch;
  const origSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origSupabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origMlKey = process.env.MAILERLITE_API_KEY;
  const origMlGroup = process.env.MAILERLITE_GROUP_ID;

  let calls: FetchCall[] = [];

  beforeEach(() => {
    calls = [];
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
    process.env.MAILERLITE_API_KEY = "test-ml-key";
    process.env.MAILERLITE_GROUP_ID = "grp-waitlist";

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push({ url, init });
      if (url.includes("/rest/v1/waitlist_signups") && (init?.method ?? "GET") === "GET") {
        return new Response("null", {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/rest/v1/waitlist_signups") && init?.method === "POST") {
        return new Response("[]", {
          status: 201,
          headers: { "content-type": "application/json" },
        });
      }
      if (url === MAILERLITE_URL) {
        return new Response("{}", {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("not found", { status: 404 });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    if (origSupabaseUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = origSupabaseUrl;
    if (origSupabaseKey === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origSupabaseKey;
    if (origMlKey === undefined) delete process.env.MAILERLITE_API_KEY;
    else process.env.MAILERLITE_API_KEY = origMlKey;
    if (origMlGroup === undefined) delete process.env.MAILERLITE_GROUP_ID;
    else process.env.MAILERLITE_GROUP_ID = origMlGroup;
  });

  it("syncs new survey waitlist signups to MailerLite and returns 200", async () => {
    const req = new NextRequest("https://velaforcrew.com/api/survey/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "Crew@Example.com",
        name: "Alex",
        airline: "Example Air",
      }),
    });
    const res = await POST(req);
    assert.equal(res.status, 200);

    const mlCalls = calls.filter((c) => c.url === MAILERLITE_URL);
    assert.equal(mlCalls.length, 1);
    const body = JSON.parse(String(mlCalls[0].init?.body ?? "{}")) as {
      email: string;
      fields: { name: string; company?: string };
      groups?: string[];
    };
    assert.equal(body.email, "crew@example.com");
    assert.equal(body.fields.name, "Alex");
    assert.equal(body.fields.company, "Example Air");
    assert.deepEqual(body.groups, ["grp-waitlist"]);
  });

  it("skips MailerLite gracefully when MAILERLITE_API_KEY is missing", async () => {
    delete process.env.MAILERLITE_API_KEY;
    const req = new NextRequest("https://velaforcrew.com/api/survey/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "crew2@example.com", name: "Sam" }),
    });
    const res = await POST(req);
    assert.equal(res.status, 200);
    assert.equal(calls.filter((c) => c.url === MAILERLITE_URL).length, 0);
  });
});
