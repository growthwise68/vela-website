import { NextRequest, NextResponse } from "next/server";
import { PKPass } from "passkit-generator";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { normalizeCreatorCode } from "@/lib/pay/creators";
import { buildCreatorShareUrl } from "@/lib/pay/creator-partner";
import { WALLET_CONFIG } from "@/lib/referral/code";
import { WALLET_ASSETS } from "@/app/api/referral/wallet/apple/wallet-assets";

export const runtime = "nodejs";

function decodeBase64Env(name: string): Buffer | null {
  const raw = process.env[name]?.trim();
  if (!raw) return null;
  return Buffer.from(raw, "base64");
}

export async function GET(req: NextRequest) {
  const code = normalizeCreatorCode(req.nextUrl.searchParams.get("code"));
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "supabase_admin_not_configured" },
      { status: 503 }
    );
  }

  const { data: creator, error } = await supabase
    .from("creators")
    .select("code, display_name, active")
    .eq("code", code)
    .eq("active", true)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "creator_lookup_failed" },
      { status: 500 }
    );
  }
  if (!creator) {
    return NextResponse.json({ error: "creator_not_found" }, { status: 404 });
  }

  const signerCert = decodeBase64Env("APPLE_WALLET_SIGNER_CERT_BASE64");
  const signerKey = decodeBase64Env("APPLE_WALLET_SIGNER_KEY_BASE64");
  const wwdr = decodeBase64Env("APPLE_WALLET_WWDR_CERT_BASE64");

  if (!signerCert || !signerKey || !wwdr) {
    return NextResponse.json(
      {
        error: "wallet_signing_unconfigured",
        passTypeId: WALLET_CONFIG.applePassTypeId,
      },
      { status: 503 }
    );
  }

  const passTypeIdentifier =
    process.env.APPLE_WALLET_PASS_TYPE_ID?.trim() ||
    WALLET_CONFIG.applePassTypeId;
  const teamIdentifier =
    process.env.APPLE_WALLET_TEAM_ID?.trim() || "974MXV527T";
  const shareUrl = buildCreatorShareUrl(creator.code);

  try {
    const passJson = {
      formatVersion: 1,
      passTypeIdentifier,
      serialNumber: `vela-partner-${creator.code}`,
      teamIdentifier,
      organizationName: "VÉLA for Crew",
      description: `${creator.display_name} × VÉLA Partner Invite — 30-day free trial`,
      logoText: "VÉLA",
      foregroundColor: "rgb(250, 246, 240)",
      backgroundColor: "rgb(26, 37, 64)",
      labelColor: "rgb(200, 155, 60)",
      generic: {
        primaryFields: [
          {
            key: "offer",
            label: "PARTNER INVITE",
            value: "30 DAYS FREE",
          },
        ],
        secondaryFields: [
          {
            key: "code",
            label: "PARTNER CODE",
            value: creator.code,
          },
          {
            key: "partner",
            label: "PARTNER",
            value: creator.display_name,
          },
        ],
        backFields: [
          {
            key: "how_to_share",
            label: "How to share",
            value:
              `Double-click your iPhone side button to pull up this pass — even offline. Have crew scan the QR code or visit ${shareUrl} to unlock a 30-day free trial.`,
          },
          {
            key: "link",
            label: "Partner link",
            value: shareUrl,
          },
        ],
      },
    };

    const pass = new PKPass(
      {
        "pass.json": Buffer.from(JSON.stringify(passJson)),
        "icon.png": WALLET_ASSETS.icon,
        "icon@2x.png": WALLET_ASSETS.icon2x,
        "logo.png": WALLET_ASSETS.logo,
        "logo@2x.png": WALLET_ASSETS.logo2x,
      },
      {
        wwdr,
        signerCert,
        signerKey,
        signerKeyPassphrase:
          process.env.APPLE_WALLET_SIGNER_KEY_PASSPHRASE?.trim() || undefined,
      }
    );

    pass.type = "generic";
    pass.setBarcodes({
      format: "PKBarcodeFormatQR",
      message: shareUrl,
      messageEncoding: "iso-8859-1",
      altText: creator.code,
    });

    const buffer = pass.getAsBuffer();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": `attachment; filename="vela-partner-${creator.code.toLowerCase()}.pkpass"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Creator Apple Wallet pass generation failed:", err);
    return NextResponse.json(
      { error: "wallet_pass_generation_failed" },
      { status: 500 }
    );
  }
}
