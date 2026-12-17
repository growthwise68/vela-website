import { NextRequest, NextResponse } from "next/server";
import { normalizeReferralCode, WALLET_CONFIG } from "@/lib/referral/code";

export async function GET(req: NextRequest) {
  const code = normalizeReferralCode(req.nextUrl.searchParams.get("code"));
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const saJson = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON?.trim();
  if (!saJson) {
    return NextResponse.json(
      {
        error: "wallet_signing_unconfigured",
        issuerId: WALLET_CONFIG.googleIssuerId,
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    { error: "wallet_pass_builder_pending_approval" },
    { status: 503 }
  );
}
