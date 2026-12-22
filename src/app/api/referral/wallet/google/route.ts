import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  buildJoinUrl,
  normalizeReferralCode,
  WALLET_CONFIG,
} from "@/lib/referral/code";

export const runtime = "nodejs";

type ServiceAccount = {
  client_email?: string;
  private_key?: string;
};

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function parseServiceAccount(): {
  clientEmail: string;
  privateKey: string;
} | null {
  const raw = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ServiceAccount;
    const clientEmail = parsed.client_email?.trim();
    const privateKey = parsed.private_key?.replace(/\\n/g, "\n").trim();
    if (!clientEmail || !privateKey) return null;
    return { clientEmail, privateKey };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const code = normalizeReferralCode(req.nextUrl.searchParams.get("code"));
  if (!code) {
    return NextResponse.json({ error: "invalid_code" }, { status: 400 });
  }

  const creds = parseServiceAccount();
  if (!creds) {
    return NextResponse.json(
      {
        error: "wallet_signing_unconfigured",
        issuerId: WALLET_CONFIG.googleIssuerId,
      },
      { status: 503 }
    );
  }

  try {
    const issuerId =
      process.env.GOOGLE_WALLET_ISSUER_ID?.trim() ||
      WALLET_CONFIG.googleIssuerId;
    const classId = `${issuerId}.vela_crew_invite_v1`;
    const objectId = `${issuerId}.vela_invite_${code}`;
    const joinUrl = buildJoinUrl(code);

    const genericClass = {
      id: classId,
    };

    const genericObject = {
      id: objectId,
      classId,
      state: "ACTIVE",
      hexBackgroundColor: "#1A2540",
      logo: {
        sourceUri: {
          uri: "https://velaforcrew.com/icon-192.png",
        },
        contentDescription: {
          defaultValue: {
            language: "en-US",
            value: "VÉLA",
          },
        },
      },
      cardTitle: {
        defaultValue: {
          language: "en-US",
          value: "VÉLA CREW INVITE",
        },
      },
      subheader: {
        defaultValue: {
          language: "en-US",
          value: "GIVE CREW",
        },
      },
      header: {
        defaultValue: {
          language: "en-US",
          value: "30 DAYS FREE",
        },
      },
      barcode: {
        type: "QR_CODE",
        value: joinUrl,
        alternateText: code,
      },
      textModulesData: [
        {
          id: "crew_code",
          header: "CREW CODE",
          body: code,
        },
        {
          id: "how_to_share",
          header: "HOW TO SHARE",
          body:
            "Have crew scan the QR code or enter your 6-letter code at " +
            joinUrl +
            " to unlock a 30-day free trial.",
        },
      ],
    };

    const header = { alg: "RS256", typ: "JWT" };
    const claims = {
      iss: creds.clientEmail,
      aud: "google",
      origins: ["https://velaforcrew.com"],
      typ: "savetowallet",
      payload: {
        genericClasses: [genericClass],
        genericObjects: [genericObject],
      },
    };

    const signingInput = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(claims))}`;
    const signer = crypto.createSign("RSA-SHA256");
    signer.update(signingInput);
    signer.end();
    const signature = signer.sign(creds.privateKey);
    const jwt = `${signingInput}.${base64Url(signature)}`;

    return NextResponse.redirect(`https://pay.google.com/gp/v/save/${jwt}`, {
      status: 302,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("Google Wallet pass generation failed:", err);
    return NextResponse.json(
      { error: "wallet_pass_generation_failed" },
      { status: 500 }
    );
  }
}
