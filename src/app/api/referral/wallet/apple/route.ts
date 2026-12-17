import { NextRequest, NextResponse } from "next/server";
import { normalizeReferralCode, WALLET_CONFIG } from "@/lib/referral/code";

export async function GET(req: NextRequest) {
  const code = normalizeReferralCode(req.nextUrl.searchParams.get("code"));
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const p12Base64 = process.env.APPLE_WALLET_P12_BASE64?.trim();
  const wwdrPem = process.env.APPLE_WALLET_WWDR_PEM?.trim();
  if (!p12Base64 || !wwdrPem) {
    return NextResponse.json(
      {
        error: "wallet_signing_unconfigured",
        passTypeId: WALLET_CONFIG.applePassTypeId,
      },
      { status: 503 }
    );
  }

  return NextResponse.json(
    { error: "wallet_pass_builder_pending_certs" },
    { status: 503 }
  );
}
