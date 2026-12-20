import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { PKPass } from "passkit-generator";
import {
  buildJoinUrl,
  normalizeReferralCode,
  WALLET_CONFIG,
} from "@/lib/referral/code";

export const runtime = "nodejs";

function decodeBase64Env(name: string): Buffer | null {
  const raw = process.env[name]?.trim();
  if (!raw) return null;
  return Buffer.from(raw, "base64");
}

export async function GET(req: NextRequest) {
  const code = normalizeReferralCode(req.nextUrl.searchParams.get("code"));
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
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
  const joinUrl = buildJoinUrl(code);

  try {
    const walletAssetsDir = path.join(process.cwd(), "public", "wallet");
    const [icon, icon2x, logo, logo2x] = await Promise.all([
      readFile(path.join(walletAssetsDir, "icon.png")),
      readFile(path.join(walletAssetsDir, "icon@2x.png")),
      readFile(path.join(walletAssetsDir, "logo.png")),
      readFile(path.join(walletAssetsDir, "logo@2x.png")),
    ]);

    const passJson = {
      formatVersion: 1,
      passTypeIdentifier,
      serialNumber: `vela-invite-${code}`,
      teamIdentifier,
      organizationName: "VÉLA for Crew",
      description: "VÉLA Crew Invite — 30-day free trial",
      logoText: "VÉLA",
      foregroundColor: "rgb(250, 246, 240)",
      backgroundColor: "rgb(26, 37, 64)",
      labelColor: "rgb(200, 155, 60)",
      generic: {
        primaryFields: [
          {
            key: "offer",
            label: "GIVE CREW",
            value: "30 DAYS FREE",
          },
        ],
        secondaryFields: [
          {
            key: "code",
            label: "CREW CODE",
            value: code,
          },
        ],
        backFields: [
          {
            key: "how_to_share",
            label: "How to share",
            value:
              "Double-click your iPhone side button to pull up this pass — even offline. Have crew scan the QR code or enter your 6-letter code at velaforcrew.com/join/" +
              code +
              " to unlock a 30-day free trial.",
          },
          {
            key: "link",
            label: "Invite link",
            value: joinUrl,
          },
        ],
      },
    };

    const pass = new PKPass(
      {
        "pass.json": Buffer.from(JSON.stringify(passJson)),
        "icon.png": icon,
        "icon@2x.png": icon2x,
        "logo.png": logo,
        "logo@2x.png": logo2x,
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
      message: joinUrl,
      messageEncoding: "iso-8859-1",
      altText: code,
    });

    const buffer = pass.getAsBuffer();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": `attachment; filename="vela-invite-${code}.pkpass"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Apple Wallet pass generation failed:", err);
    return NextResponse.json(
      { error: "wallet_pass_generation_failed" },
      { status: 500 }
    );
  }
}
