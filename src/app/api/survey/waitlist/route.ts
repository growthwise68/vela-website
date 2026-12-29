import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function syncWaitlistToMailerLite(params: {
  email: string;
  name: string;
  airline: string | null;
}): Promise<void> {
  const apiKey = process.env.MAILERLITE_API_KEY?.trim() ?? "";
  if (!apiKey) {
    console.warn("[survey-waitlist] MAILERLITE_API_KEY not set — skipping");
    return;
  }
  const groupId = process.env.MAILERLITE_GROUP_ID?.trim() ?? "";
  const payload: Record<string, unknown> = {
    email: params.email,
    fields: {
      name: params.name,
      ...(params.airline ? { company: params.airline } : {}),
    },
    ...(groupId ? { groups: [groupId] } : {}),
  };
  try {
    const res = await fetch("https://connect.mailerlite.com/api/subscribers", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("[survey-waitlist] MailerLite sync failed:", res.status, text);
    }
  } catch (err) {
    console.error("[survey-waitlist] MailerLite sync error:", err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json({ error: "Service is not configured" }, { status: 503 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const body = await req.json();
    const { email, name, airline } = body as {
      email?: string;
      name?: string;
      airline?: string | null;
    };

    if (!email || !validateEmail(email)) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }
    if (!name || name.trim().length === 0) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const airlineNormalized =
      typeof airline === "string" && airline.trim().length > 0 ? airline.trim() : null;
    const emailLower = email.toLowerCase();

    const { data: dup } = await supabase
      .from("waitlist_signups")
      .select("id")
      .eq("email", emailLower)
      .maybeSingle();

    if (dup) {
      return NextResponse.json(
        { error: "This email is already on our list" },
        { status: 409 }
      );
    }

    const { error: insertErr } = await supabase.from("waitlist_signups").insert({
      email: emailLower,
      name: name.trim(),
      airline: airlineNormalized,
      source: "survey_waitlist",
    });

    if (insertErr) {
      console.error("Survey waitlist insert error:", insertErr);
      return NextResponse.json({ error: "Failed to save" }, { status: 500 });
    }

    await syncWaitlistToMailerLite({
      email: emailLower,
      name: name.trim(),
      airline: airlineNormalized,
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (e) {
    console.error("Survey waitlist API error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
