import type { Metadata } from "next";
import { FullBleed } from "@/components/FullBleed";
import { TableOfContents } from "@/components/ui/TableOfContents";

const TERMS_URL = "https://velaforcrew.com/terms";
const TERMS_DESCRIPTION = "Terms governing use of the VÉLA website and app.";
const DEFAULT_IMAGE = { url: "https://velaforcrew.com/opengraph-image", width: 1200, height: 630 };

export const metadata: Metadata = {
  title: "Terms of Service",
  description: TERMS_DESCRIPTION,
  alternates: { canonical: TERMS_URL },
  openGraph: {
    title: "Terms of Service — VÉLA",
    description: TERMS_DESCRIPTION,
    url: TERMS_URL,
    type: "website",
    siteName: "VÉLA for Crew",
    images: [DEFAULT_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service — VÉLA",
    description: TERMS_DESCRIPTION,
    images: [DEFAULT_IMAGE],
  },
};

const tocItems = [
  { id: "agreement", label: "Agreement to these terms" },
  { id: "what-vela-is", label: "What VÉLA is" },
  { id: "no-medical-advice", label: "No medical advice" },
  { id: "no-safety-guarantee", label: "No safety guarantee" },
  { id: "independence", label: "Independence from your airline" },
  { id: "accuracy", label: "Accuracy of estimates" },
  { id: "your-account", label: "Your account" },
  { id: "acceptable-use", label: "Acceptable use" },
  { id: "ip", label: "Intellectual property" },
  { id: "billing", label: "Subscriptions & billing" },
  { id: "third-party", label: "Third-party services" },
  { id: "liability", label: "Limitation of liability" },
  { id: "changes-service", label: "Changes to the service" },
  { id: "changes-terms", label: "Changes to these terms" },
  { id: "governing-law", label: "Governing law" },
  { id: "contact", label: "Contact" },
];

export default function TermsPage() {
  return (
    <div className="w-full">
      <TableOfContents items={tocItems} />
      <FullBleed className="bg-cream py-16 md:py-20">
        <div className="max-w-3xl mx-auto px-6 md:px-8">
          <article className="prose-vela">
      <h1 className="font-display text-5xl md:text-6xl font-light text-ink mb-4 leading-tight border-b-2 border-gold pb-4">
        Terms of service
      </h1>
      <p className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-inkFaint mb-8">
        Version 2.0 — 14 June 2026
      </p>

      <h2 id="agreement">Agreement to these terms</h2>
      <p>
        By accessing the VÉLA website or using the VÉLA mobile application, you agree to be
        bound by these terms of service. If you do not agree, please do not use VÉLA.
      </p>
      <p>
        VÉLA is operated by Vela4Crew Inc., a Delaware corporation (&ldquo;VÉLA&rdquo;,
        &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;).
      </p>

      <h2 id="what-vela-is">What VÉLA is</h2>
      <p>
        VÉLA is a <strong>personal lifestyle planning</strong> tool for people who work
        across time zones, primarily long-haul cabin crew. It uses published sleep science
        models and your schedule to generate body-clock and sleep timing estimates.
      </p>
      <p>
        All outputs — including body-clock, sleep timing, and other planning estimates — are <strong>informational estimates for personal planning purposes
        only</strong>. They are not medical assessments, diagnostic results, or safety
        determinations.
      </p>

      <h2 id="no-medical-advice">No medical advice</h2>
      <p>
        VÉLA does not provide medical, health, or clinical advice. Nothing in the app or on
        this website should be interpreted as a medical recommendation. If you have concerns
        about fatigue, sleep, or your health, consult a qualified healthcare professional.
      </p>

      <h2 id="no-safety-guarantee">No safety or operational guarantee</h2>
      <p>
        VÉLA is <strong>not a safety system</strong>. You remain solely responsible for your
        own fitness for duty. The app&rsquo;s estimates do not replace your employer&rsquo;s
        fitness-for-duty assessments, crew scheduling requirements, or applicable regulations.
      </p>
      <p>
        VÉLA is <strong>not</strong> an approved Fatigue Risk Management System (FRMS)
        component under ICAO, FAA, EASA, or any national aviation authority. It is a personal
        lifestyle planning tool and must not be used as a substitute for any operator-approved
        FRMS.
      </p>

      <h2 id="independence">Independence from your airline</h2>
      <p>
        VÉLA operates entirely independently of your airline, employer, and any aviation
        authority. We do not access, request, or store internal airline systems data, crew
        management data, or any airline-issued credentials. Your use of VÉLA is private —
        no information is shared with your employer or any party acting on their behalf.
        See our <a className="text-gold underline decoration-gold/40" href="/privacy">Privacy Policy</a> for full details.
      </p>

      <h2 id="accuracy">Accuracy of estimates</h2>
      <p>
        The app&rsquo;s estimates are based on population-level sleep science
        models and the schedule information you enter. They reflect assumed patterns, not
        measured physiological data. Individual results may vary significantly. Estimates are
        not guarantees of actual alertness or performance.
      </p>

      <h2 id="your-account">Your account</h2>
      <p>
        You are responsible for maintaining the security of your account credentials and for
        all activity that occurs under your account. Notify us promptly if you suspect
        unauthorised access. We reserve the right to suspend accounts that violate these terms.
      </p>

      <h2 id="acceptable-use">Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Use VÉLA for any unlawful purpose or in violation of any applicable law.</li>
        <li>Attempt to reverse-engineer, decompile, or extract source code from the app.</li>
        <li>Interfere with or disrupt the integrity or performance of VÉLA or its servers.</li>
        <li>
          Use VÉLA in any context where its outputs could be treated as safety-critical or
          operationally authoritative.
        </li>
        <li>Misrepresent VÉLA&rsquo;s capabilities to third parties, including employers or regulators.</li>
      </ul>

      <h2 id="ip">Intellectual property</h2>
      <p>
        The VÉLA name, logo, app design, and all content we create are our property or
        licensed to us. Your schedule data and preferences that you enter remain yours. We
        do not claim ownership of the information you provide.
      </p>
      <p>
        You grant us a limited licence to process your data solely to provide the service to
        you, as described in our{" "}
        <a className="text-gold underline decoration-gold/40" href="/privacy">Privacy Policy</a>.
      </p>

      <h2 id="billing">Subscriptions, billing and cancellation</h2>
      <p>
        VÉLA offers paid subscriptions on a monthly or annual basis. Prices are listed in USD on
        our{" "}
        <a className="text-gold underline decoration-gold/40" href="/pricing">pricing page</a> and
        are the same in every market. Depending on your country, sales tax or VAT may be added at
        checkout; the exact total payable is shown before you confirm payment.
      </p>
      <p>
        <strong>Subscriptions renew automatically</strong> at the end of each billing period at the
        then-current price for your plan, until cancelled. You may cancel at any time. If you
        subscribed through the App Store or Google Play, cancel in your device&rsquo;s subscription
        settings. If you subscribed directly through this website, use the manage-subscription link
        in your purchase receipt or contact us and we will cancel it for you. Cancellation stops
        future renewals and takes effect at the end of the current billing period; it does not by
        itself trigger a refund, which is governed by our{" "}
        <a className="text-gold underline decoration-gold/40" href="/refund-policy">Refund Policy</a>.
      </p>
      <p>
        Purchases made directly through this website are sold by{" "}
        <strong>Vela4Crew Inc.</strong>, the seller and{" "}
        <strong>merchant of record</strong> (Vela4Crew Inc., a Delaware corporation, 131
        Continental Dr, Suite 305, Newark, DE 19713, USA). Payments are processed securely by
        Stripe through RevenueCat, our subscription platform; we never see or store your full card
        details. Prices are in US dollars and are shown at checkout before you pay; the amount
        shown at checkout is the total you are charged. Vela4Crew Inc. is responsible for any sales
        tax or VAT that applies to these purchases, and issues the receipt for each payment. No
        sales tax or VAT is added at checkout. Purchases made through the App Store or Google Play
        are governed by the terms of the respective store.
      </p>

      <h2 id="third-party">Third-party services</h2>
      <p>
        VÉLA uses third-party infrastructure (including Google Firebase, Supabase, MailerLite,
        and Vercel) to operate the service, and RevenueCat and Stripe for payments made through
        this website.
        Those services are governed by their own terms and privacy policies. We are not
        responsible for the practices of third-party services we use to operate VÉLA.
      </p>

      <h2 id="liability">Limitation of liability</h2>
      <p>
        To the maximum extent permitted by applicable law, Vela4Crew Inc. and its officers,
        employees, and contractors shall not be liable for any direct, indirect, incidental,
        special, or consequential loss arising from your use of, or inability to use, the app
        or website — including any decisions made based on any estimates or planning
        suggestions provided by VÉLA.
      </p>
      <p>
        VÉLA is provided &ldquo;as is&rdquo; without warranty of any kind, express or implied,
        including warranties of merchantability, fitness for a particular purpose, or
        non-infringement.
      </p>

      <h2 id="changes-service">Changes to the service</h2>
      <p>
        We may modify, suspend, or discontinue any part of VÉLA at any time. We will
        endeavour to give reasonable notice of material changes where practicable.
      </p>

      <h2 id="changes-terms">Changes to these terms</h2>
      <p>
        We may update these terms from time to time. When we do, we will revise the date at
        the top of this page. Continued use of VÉLA after changes take effect constitutes
        your acceptance of the updated terms. For material changes, we will provide notice
        through the app or by email.
      </p>

      <h2 id="governing-law">Governing law</h2>
      <p>
        These terms are governed by the laws of the State of Delaware, United States, without
        regard to its conflict of law provisions. Any disputes arising under these terms shall
        be subject to the exclusive jurisdiction of the courts located in Delaware.
      </p>

      <h2 id="contact">Contact</h2>
      <p>
        Questions about these terms can be directed to{" "}
        <a className="text-gold underline decoration-gold/40" href="mailto:founder@velaforcrew.com">
          founder@velaforcrew.com
        </a>{" "}
        or via the{" "}
        <a className="text-gold underline decoration-gold/40" href="/support">support page</a>.
      </p>
      <p>
        Vela4Crew Inc., 131 Continental Dr, Suite 305, Newark, DE 19713, USA.
      </p>

      <p className="mt-8 font-mono text-xs uppercase tracking-[0.15em] text-inkFaint">
        Version 2.0 — 14 June 2026
      </p>
          </article>
        </div>
      </FullBleed>
    </div>
  );
}
