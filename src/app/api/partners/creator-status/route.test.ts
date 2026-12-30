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
  refund_buffer_days: number;
  min_payout_cents: number;
  dashboard_token: string;
  invite_token: string | null;
  invite_consumed_at: string | null;
  active: boolean;
  created_at: string;
};

let rows: MockRow[] = [];

function pgIlikeMatch(value: string, pattern: string): boolean {
  let regex = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "\\" && i + 1 < pattern.length) {
      regex += pattern[++i].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    } else if (ch === "%") {
      regex += ".*";
    } else if (ch === "_") {
      regex += ".";
    } else {
      regex += ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
  }
  regex += "$";
  return new RegExp(regex, "i").test(value);
}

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
            ilike(col: string, val: string) {
              filters.push((r) => {
                const cell = (r as Record<string, unknown>)[col];
                return typeof cell === "string" && pgIlikeMatch(cell, val);
              });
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
            is(col: string, val: unknown) {
              filters.push((r) => (r as Record<string, unknown>)[col] === val);
              return builder;
            },
            select() {
              return {
                async maybeSingle() {
                  if (
                    patch.firebase_uid &&
                    rows.some((r) => r.firebase_uid === patch.firebase_uid)
                  ) {
                    return {
                      data: null,
                      error: { code: "23505", message: "duplicate firebase_uid" },
                    };
                  }
                  const found = rows.find((r) => filters.every((fn) => fn(r))) ?? null;
                  if (!found) return { data: null, error: null };
                  Object.assign(found, patch);
                  return { data: { firebase_uid: found.firebase_uid }, error: null };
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

function makeReq(body: unknown, secret: string | null = "test-secret") {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (secret !== null) {
    headers.Authorization = `Bearer ${secret}`;
  }
  return new NextRequest("https://velaforcrew.com/api/partners/creator-status", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

describe("POST /api/partners/creator-status", () => {
  const origSecret = process.env.REVENUECAT_PARTNER_WEBHOOK_SECRET;

  beforeEach(async () => {
    ({ POST } = await import("./route"));
    process.env.REVENUECAT_PARTNER_WEBHOOK_SECRET = "test-secret";
    rows = [
      {
        code: "CAPTAINALEX",
        display_name: "Captain Alex",
        email: "alex@example.com",
        firebase_uid: null,
        commission_rate: 0.25,
        payout_window_months: 12,
        refund_buffer_days: 30,
        min_payout_cents: 5000,
        dashboard_token: "dash-tok-123",
        invite_token: null,
        invite_consumed_at: null,
        active: true,
        created_at: "2026-01-01T00:00:00.000Z",
      },
      {
        code: "PAUSEDUSER",
        display_name: "Paused Creator",
        email: "paused@example.com",
        firebase_uid: "uid-paused",
        commission_rate: 0.2,
        payout_window_months: 12,
        refund_buffer_days: 30,
        min_payout_cents: 5000,
        dashboard_token: "dash-paused",
        invite_token: null,
        invite_consumed_at: null,
        active: false,
        created_at: "2026-01-01T00:00:00.000Z",
      },
    ];
  });

  afterEach(() => {
    if (origSecret === undefined) delete process.env.REVENUECAT_PARTNER_WEBHOOK_SECRET;
    else process.env.REVENUECAT_PARTNER_WEBHOOK_SECRET = origSecret;
  });

  it("rejects missing or invalid bearer token with 401", async () => {
    const res1 = await POST(makeReq({ uid: "u1" }, null));
    assert.equal(res1.status, 401);
    const res2 = await POST(makeReq({ uid: "u1" }, "wrong-secret"));
    assert.equal(res2.status, 401);
  });

  it("matches by email (case-insensitive) and auto-links firebase_uid on first match", async () => {
    const res = await POST(
      makeReq({ uid: "firebase-uid-1", email: "Alex@Example.com" })
    );
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.deepEqual(json, {
      creator: {
        is_active: true,
        code: "CAPTAINALEX",
        display_name: "Captain Alex",
        share_url: "https://velaforcrew.com/p/captainalex",
        dashboard_url: "https://velaforcrew.com/partner/dash-tok-123",
        hub_url: "https://velaforcrew.com/refer",
      },
    });
    assert.equal(rows[0].firebase_uid, "firebase-uid-1");
  });

  it("matches directly by firebase_uid once linked", async () => {
    rows[0].firebase_uid = "firebase-uid-1";
    const res = await POST(makeReq({ uid: "firebase-uid-1" }));
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.creator.code, "CAPTAINALEX");
    assert.equal(json.creator.is_active, true);
  });

  it("does not treat email wildcards (% or _) as LIKE patterns", async () => {
    const resPercent = await POST(
      makeReq({ uid: "uid-attacker", email: "%" })
    );
    assert.equal(resPercent.status, 200);
    assert.deepEqual(await resPercent.json(), { creator: null });
    assert.equal(rows[0].firebase_uid, null);

    const resUnderscore = await POST(
      makeReq({ uid: "uid-attacker", email: "a_ex@example.com" })
    );
    assert.equal(resUnderscore.status, 200);
    assert.deepEqual(await resUnderscore.json(), { creator: null });
    assert.equal(rows[0].firebase_uid, null);
  });

  it("returns { creator: null } when auto-linking firebase_uid conflicts with an existing row", async () => {
    const res = await POST(
      makeReq({ uid: "uid-paused", email: "alex@example.com" })
    );
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { creator: null });
    assert.equal(rows[0].firebase_uid, null);
  });

  it("returns { creator: null } for inactive or unknown users", async () => {
    const resPaused = await POST(
      makeReq({ uid: "uid-paused", email: "paused@example.com" })
    );
    assert.equal(resPaused.status, 200);
    assert.deepEqual(await resPaused.json(), { creator: null });

    const resUnknown = await POST(
      makeReq({ uid: "uid-nobody", email: "nobody@example.com" })
    );
    assert.equal(resUnknown.status, 200);
    assert.deepEqual(await resUnknown.json(), { creator: null });
  });
});
