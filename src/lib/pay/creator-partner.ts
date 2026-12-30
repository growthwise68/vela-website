import type { SupabaseClient } from "@supabase/supabase-js";

export const SITE_ORIGIN = "https://velaforcrew.com";
export const CREATOR_HUB_URL = `${SITE_ORIGIN}/refer`;

export type CreatorPartnerRecord = {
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

export type CreatorStatusPayload = {
  is_active: true;
  code: string;
  display_name: string;
  share_url: string;
  dashboard_url: string;
  hub_url: string;
};

export type CreatorHubProfile = {
  code: string;
  display_name: string;
  commission_rate: number;
  payout_window_months: number;
  share_url: string;
  dashboard_url: string;
};

export function buildCreatorShareUrl(code: string): string {
  return `${SITE_ORIGIN}/p/${code.toLowerCase()}`;
}

export function buildCreatorDashboardUrl(dashboardToken: string): string {
  return `${SITE_ORIGIN}/partner/${dashboardToken}`;
}

export function buildCreatorSetupUrl(inviteToken: string): string {
  return `${SITE_ORIGIN}/partner/setup/${inviteToken}`;
}

export function toCreatorStatusPayload(
  row: Pick<CreatorPartnerRecord, "code" | "display_name" | "dashboard_token">
): CreatorStatusPayload {
  return {
    is_active: true,
    code: row.code,
    display_name: row.display_name,
    share_url: buildCreatorShareUrl(row.code),
    dashboard_url: buildCreatorDashboardUrl(row.dashboard_token),
    hub_url: CREATOR_HUB_URL,
  };
}

export function toCreatorHubProfile(
  row: Pick<
    CreatorPartnerRecord,
    | "code"
    | "display_name"
    | "commission_rate"
    | "payout_window_months"
    | "dashboard_token"
  >
): CreatorHubProfile {
  return {
    code: row.code,
    display_name: row.display_name,
    commission_rate: Number(row.commission_rate),
    payout_window_months: Number(row.payout_window_months),
    share_url: buildCreatorShareUrl(row.code),
    dashboard_url: buildCreatorDashboardUrl(row.dashboard_token),
  };
}

const CREATOR_SELECT_FIELDS =
  "code, display_name, email, firebase_uid, commission_rate, payout_window_months, refund_buffer_days, min_payout_cents, dashboard_token, invite_token, invite_consumed_at, active, created_at";

function escapeIlikeLiteral(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

/**
 * Looks up an active creator by `firebase_uid` first, then by case-insensitive
 * `email`. On first match by email when `firebase_uid` is not yet stored,
 * auto-links `firebase_uid` to that creator record.
 */
export async function findActiveCreatorAndLinkUid(
  supabase: SupabaseClient,
  identity: { uid?: string | null; email?: string | null }
): Promise<CreatorPartnerRecord | null> {
  const uid = identity.uid?.trim() || "";
  const email = identity.email?.trim().toLowerCase() || "";

  if (!uid && !email) {
    return null;
  }

  if (uid) {
    const { data: byUid, error: uidError } = await supabase
      .from("creators")
      .select(CREATOR_SELECT_FIELDS)
      .eq("active", true)
      .eq("firebase_uid", uid)
      .maybeSingle();

    if (uidError) {
      throw uidError;
    }
    if (byUid) {
      return byUid as CreatorPartnerRecord;
    }
  }

  if (email) {
    const { data: byEmail, error: emailError } = await supabase
      .from("creators")
      .select(CREATOR_SELECT_FIELDS)
      .eq("active", true)
      .ilike("email", escapeIlikeLiteral(email))
      .maybeSingle();

    if (emailError) {
      throw emailError;
    }
    if (byEmail) {
      const record = byEmail as CreatorPartnerRecord;
      if (uid && !record.firebase_uid) {
        const { data: linked, error: linkError } = await supabase
          .from("creators")
          .update({ firebase_uid: uid })
          .eq("code", record.code)
          .is("firebase_uid", null)
          .select("firebase_uid")
          .maybeSingle();

        if (linkError) {
          if (linkError.code !== "23505") {
            console.error("[creator-partner] failed to link firebase_uid:", linkError);
          }
          return null;
        }
        if (!linked) {
          return null;
        }
        return { ...record, firebase_uid: linked.firebase_uid };
      }
      return record;
    }
  }

  return null;
}
