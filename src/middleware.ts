import { NextRequest, NextResponse } from "next/server";

const CANONICAL_HOST = "velaforcrew.com";

/**
 * Keeps velaforcrew.com as the one indexable host.
 *
 * - A request that reaches a Production deployment (VERCEL_ENV === "production")
 *   on any host other than the real domain is a Vercel-assigned production
 *   alias (e.g. vela-website-lilac.vercel.app, vela-website.vercel.app, or a
 *   future one) — those always point at the same Production deployment as
 *   velaforcrew.com, so they're permanently redirected to it.
 * - Preview deployments run with VERCEL_ENV !== "production", so their own
 *   per-deployment *.vercel.app URLs are left alone (they're how changes get
 *   reviewed before merging) but still get X-Robots-Tag: noindex, same as any
 *   other non-canonical host.
 */
export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").split(":")[0];

  if (host === CANONICAL_HOST) {
    return NextResponse.next();
  }

  if (process.env.VERCEL_ENV === "production") {
    const url = req.nextUrl.clone();
    url.protocol = "https:";
    url.host = CANONICAL_HOST;
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex");
  return res;
}

export const config = {
  matcher: ["/((?!_next/).*)"],
};
