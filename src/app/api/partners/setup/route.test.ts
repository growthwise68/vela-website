import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

type MockRow = {
  code: string;
  display_name: string;
  email: string | null;
  firebase_uid: string | null;
  commission_rate: number;
  payout_window_months: number;
  dashboard_token: string;
  invite_token: string | null;
  invite_consumed_at: string | null;
  active: boolean;
};

let rows: MockRow[] = [];

function createMockSupabase() {
  return {
    from(table: string) {
      assert.equal(table, "creators");
      return {
        select() {
          const filters: Array<(r: MockRow) => boolean> = [];
          const builder = {
            eq(col: string, val: unknown) {
              filters.push((r) => (r as Record<string, unknown>)[col] === val);
              return builder;
            },
            async maybeSingle() {
              const found = rows.find((r) => filters.every((fn) => fn(r))) ?? null;
              return { data: found ? { ...found } : null, error: null };
            },
          };
          return builder;
        },
        update(patch: Partial<MockRow>) {
          const filters: Array<(r: MockRow) => boolean> = [];
          const builder = {
            eq(col: string, val: unknown) {
              filters.push((r) => (r as Record<string, unknown>)[col] === val);
              return builder;
            },
            select() {
              return {
                async maybeSingle() {
                  const found = rows.find((r) => filters.every((fn) => fn(r))) ?? null;
                  if (!found) return { data: null, error: null };
                  Object.assign(found, patch);
                  return { data: { ...found }, error: null };
                },
              };
            },
          };
          return builder;
        },
      };
    },
  };
}

mock.module("@/lib/supabase-admin", {
  namedExports: {
    getSupabaseAdmin: () => createMockSupabase(),
  },
});

let POST: typeof import("./route").POST;

const FIREBASE_LOOKUP_URL =
  "https://identitytoolkit.googleapis.com/v1/accounts:lookup";

function makeReq(body: unknown, token: string | null = "valid-fb-token") {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token !== null) {
    headers.Authorization = `Bearer ${token}`;
  }
  return new NextRequest("https://velaforcrew.com/api/partners/setup", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("POST /api/partners/setup", () => {
  const origFbKey = process.env.FIREBASE_WEB_API_KEY;
  const origFetch = globalThis.fetch;

  beforeEach(async () => {
    ({ POST } = await import("./route"));
    process.env.FIREBASE_WEB_API_KEY = "test-fb-key";
    rows = [
      {
        code: "NEWCREATOR",
        display_name: "New Creator",
        email: "new@example.com",
        firebase_uid: null,
        commission_rate: 0.3,
        payout_window_months: 12,
        dashboard_token: "dash-new",
        invite_token: "one-time-tok",
        invite_consumed_at: null,
        active: false,
      },
    ];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      if (String(input).startsWith(FIREBASE_LOOKUP_URL)) {
        return new Response(
          JSON.stringify({
            users: [{ localId: "uid-new", email: "new@example.com" }],
          }),
          { status: 200 }
        );
      }
      throw new Error(`Unexpected fetch: ${String(input)}`);
    }) as typeof fetch;
  });

  afterEach(() => {
    if (origFbKey === undefined) delete process.env.FIREBASE_WEB_API_KEY;
    else process.env.FIREBASE_WEB_API_KEY = origFbKey;
    globalThis.fetch = origFetch;
  });

  it("rejects unauthenticated requests with 401", async () => {
    const res = await POST(makeReq({ token: "one-time-tok" }, null));
    assert.equal(res.status, 401);
  });

  it("activates creator on valid one-time token and consumes token", async () => {
    const res = await POST(makeReq({ token: "one-time-tok" }));
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.deepEqual(json, {
      creator: {
        code: "NEWCREATOR",
        display_name: "New Creator",
        commission_rate: 0.3,
        payout_window_months: 12,
        share_url: "https://velaforcrew.com/p/newcreator",
        dashboard_url: "https://velaforcrew.com/partner/dash-new",
      },
    });
    assert.equal(rows[0].active, true);
    assert.equal(rows[0].firebase_uid, "uid-new");
    assert.equal(rows[0].invite_token, null);
    assert.ok(rows[0].invite_consumed_at);

    // Second use of the same one-time token fails with 404.
    const resReuse = await POST(makeReq({ token: "one-time-tok" }));
    assert.equal(resReuse.status, 404);
  });
});
