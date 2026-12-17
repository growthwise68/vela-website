import type { Metadata } from "next";
import { FullBleed } from "@/components/FullBleed";
import { TableOfContents } from "@/components/ui/TableOfContents";

const REFUND_URL = "https://velaforcrew.com/refund-policy";
const REFUND_DESCRIPTION = "How refunds work for VÉLA subscriptions.";
const DEFAULT_IMAGE = { url: "https://velaforcrew.com/opengraph-image", width: 1200, height: 630 };

export const metadata: Metadata = {
  title: "Refund Policy",
  description: REFUND_DESCRIPTION,
  alternates: { canonical: REFUND_URL },
  openGraph: {
    title: "Refund Policy — VÉLA",
    description: REFUND_DESCRIPTION,
    url: REFUND_URL,
    type: "website",
    siteName: "VÉLA for Crew",
    images: [DEFAULT_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Refund Policy — VÉLA",
    description: REFUND_DESCRIPTION,
    images: [DEFAULT_IMAGE],
  },
};

const tocItems = [
  { id: "app-store", label: "App Store / Google Play" },
  { id: "direct", label: "Purchased directly" },
  { id: "how-to-request", label: "How to request one" },
  { id: "cancelling", label: "Cancelling instead" },
];

export default function RefundPolicyPage() {
  return (
    <div className="w-full">
      <TableOfContents items={tocItems} />
      <FullBleed className="bg-cream py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <article className="prose-vela">
            <h1 className="font-display text-5xl md:text-6xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
              Refund policy
            </h1>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint mb-8">
              Version 1.2 — 10 December 2026
            </p>

            <p>
              We want VÉLA to be worth what you paid for it. If something isn&rsquo;t working for you,
              talk to us first — we&rsquo;re a small team and we read every message.
            </p>

            <h2 id="app-store">Purchased through the App Store or Google Play</h2>
            <p>
              Refunds for subscriptions purchased through Apple&rsquo;s App Store or Google Play are
              handled directly by Apple or Google under their own refund policies — we do not have the
              ability to issue these refunds ourselves. We&rsquo;re glad to help you find the right
              place to request one; just{" "}
              <a className="text-gold underline decoration-gold/40" href="/support">
                contact us
              </a>{" "}
              and we&rsquo;ll point you in the right direction.
            </p>

            <h2 id="direct">Purchased directly through velaforcrew.com</h2>
            <p>
              Subscriptions purchased directly through this website are sold by Vela4Crew Inc.,
              the seller and merchant of record, and paid through Stripe. Your 14-day free trial
              costs nothing. If you contact us within <strong>7 days of your first charge</strong> —
              the first payment taken after your free trial ends — we&apos;ll issue a full refund
              of that charge to your original payment method. (Statutory consumer rights in your
              region still apply where required by law.)
            </p>

            <h2 id="how-to-request">How to request one</h2>
            <p>
              Email{" "}
              <a className="text-gold underline decoration-gold/40" href="mailto:founder@velaforcrew.com">
                founder@velaforcrew.com
              </a>{" "}
              with your account email and the reason for your request. We aim to respond to all support
              requests within <strong>two business days</strong>. As a small team, coverage may be
              slower on nights and weekends.
            </p>

            <h2 id="cancelling">Cancelling instead of refunding</h2>
            <p>
              You can cancel your subscription at any time. If you subscribed through the App Store or
              Google Play, cancel from your device&rsquo;s subscription settings. If you subscribed
              directly on this site, use the manage-subscription link in your emailed purchase
              receipt, or contact us at{" "}
              <a href="mailto:founder@velaforcrew.com">founder@velaforcrew.com</a> and we will cancel it
              for you. Cancelling stops future renewals; it does not itself trigger a refund for the
              current billing period unless approved per the policy above.
            </p>
            {/* [MISSING: the sender name/address shown on live RC Billing receipt emails — unknown until the first live purchase; confirm it reads as Vela4Crew/VÉLA so "your emailed purchase receipt" is recognisable.] */}

            <p className="mt-8 font-sans text-xs text-inkFaint">
              Vela4Crew Inc., 131 Continental Dr, Suite 305, Newark, DE 19713, USA.
            </p>

            <p className="mt-8 font-mono text-xs uppercase tracking-[0.15em] text-inkFaint">
              Version 1.2 — 10 December 2026
            </p>
          </article>
        </div>
      </FullBleed>
    </div>
  );
}
