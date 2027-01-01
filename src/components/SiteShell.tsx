"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ATTRIBUTION_UPDATED_EVENT,
  captureAttributionFromLocation,
  readStoredAttribution,
  readStoredReferralPath,
  resolveReferralLaneTarget,
} from "@/lib/pay/attribution";
import type { PayAttribution } from "@/lib/pay/config";
import { StoreBadges } from "@/components/ui/StoreBadges";

const mainNav = [
  { href: "/how-vela-works", label: "How it works" },
  { href: "/research/crew-fatigue-survey-2026", label: "Research" },
  { href: "/briefs", label: "Briefs" },
  { href: "/pricing", label: "Pricing" },
];

const mobileSecondaryNav = [
  { href: "/survey", label: "Survey" },
  { href: "/support", label: "Support" },
];

const footerExplore = [
  { href: "/how-vela-works", label: "How it works" },
  { href: "/research/crew-fatigue-survey-2026", label: "Research" },
  { href: "/briefs", label: "Briefs" },
  { href: "/pricing", label: "Pricing" },
  { href: "/subscribe", label: "Subscribe now" },
];

const footerCrew = [
  { href: "/survey", label: "Take the survey" },
  { href: "/support", label: "Support" },
];

const footerLegal = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund-policy", label: "Refunds" },
];

function Logo({ onClick, className = "" }: { onClick?: () => void; className?: string }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={`inline-flex items-center gap-2 leading-none font-display text-3xl md:text-4xl font-medium tracking-tight text-ink hover:text-gold transition-colors ${className}`}
    >
      <img src="/vela-star.svg" alt="" aria-hidden="true" className="h-[1em] w-[1em] flex-shrink-0" />
      <span>VÉLA</span>
    </Link>
  );
}

function FooterColumn({
  title,
  items,
}: {
  title: string;
  items: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-inkFaint mb-1 md:mb-2">{title}</p>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block py-3.5 md:py-1.5 font-mono text-xs md:text-xs uppercase tracking-[0.1em] text-inkMid hover:text-gold transition-colors md:whitespace-nowrap"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isSubscribeFlow = pathname === "/subscribe" || Boolean(pathname?.startsWith("/subscribe/"));
  const isPayFlow = pathname === "/pay" || Boolean(pathname?.startsWith("/pay/")) || isSubscribeFlow;
  const isTrialFeedback = pathname === "/trial-feedback";
  const [menuOpen, setMenuOpen] = useState(false);
  const [storedLane, setStoredLane] = useState<{
    attribution: PayAttribution;
    referralPath?: string;
  }>({ attribution: {} });
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const attribution = captureAttributionFromLocation();
    setStoredLane({ attribution, referralPath: readStoredReferralPath() });
    const syncFromStorage = () => {
      setStoredLane({
        attribution: readStoredAttribution(),
        referralPath: readStoredReferralPath(),
      });
    };
    window.addEventListener(ATTRIBUTION_UPDATED_EVENT, syncFromStorage);
    return () =>
      window.removeEventListener(ATTRIBUTION_UPDATED_EVENT, syncFromStorage);
  }, [pathname]);

  const lane = resolveReferralLaneTarget(pathname, storedLane);
  const headerCtaLabel = lane.active ? "Claim 30 days free" : "Try 1 trip free";

  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      // Runs after the DOM has committed menuOpen=false, so the header
      // is no longer inert and can actually receive focus here — doing
      // this focus call eagerly (e.g. in the onClick handler) fails
      // silently because the button is still inert at that instant.
      menuButtonRef.current?.focus();
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen flex flex-col">
      {!isTrialFeedback && (
      <header
        inert={menuOpen || undefined}
        className="border-b border-warmLine bg-cream sticky top-0 z-20"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 md:px-8 py-3 md:py-4">
          <Logo className="h-10" />

          {isPayFlow ? (
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold font-semibold">
              {isSubscribeFlow ? "Subscribe" : "Phase one"}
            </span>
          ) : (
            <>
              {/* Desktop nav — links and button grouped together on the right,
                  so the only open gap is between the logo and this group */}
              <div className="hidden md:flex items-center">
                <nav className="flex items-center gap-8 font-mono text-[13px] uppercase tracking-[0.18em] text-inkMid">
                  {mainNav.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`relative h-10 inline-flex items-center transition-colors hover:text-gold after:absolute after:-bottom-1 after:left-0 after:right-0 after:h-[2px] after:transition-colors ${
                          active ? "text-ink after:bg-gold" : "text-inkMid after:bg-transparent"
                        }`}
                      >
                        <span className="leading-none translate-y-[1px]">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                <Link
                  href={lane.href}
                  className="ml-10 h-10 inline-flex items-center justify-center px-5 bg-gold text-ink font-mono font-semibold uppercase tracking-[0.18em] text-[13px] rounded-lg hover:bg-yellow-600 transition-colors"
                >
                  <span className="leading-none">{headerCtaLabel.toUpperCase()}</span>
                </Link>
              </div>

              {/* Mobile controls */}
              <div className="flex md:hidden items-center gap-2">
                <Link
                  href={lane.href}
                  className="inline-flex items-center justify-center px-4 h-11 bg-gold text-ink font-semibold rounded-lg text-xs whitespace-nowrap"
                >
                  {headerCtaLabel}
                </Link>
                <button
                  ref={menuButtonRef}
                  type="button"
                  aria-label="Open menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen(true)}
                  className="flex items-center justify-center w-11 h-11 text-ink flex-shrink-0"
                >
                  <span className="text-2xl leading-none" aria-hidden="true">☰</span>
                </button>
              </div>
            </>
          )}
        </div>
      </header>
      )}

      {/* Mobile full-screen menu */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-0 z-30 bg-cream md:hidden motion-safe:animate-[menuIn_0.2s_ease-out] overflow-y-auto"
        >
          <div className="flex items-center justify-between px-6 py-3 border-b border-warmLine">
            <Logo onClick={closeMenu} />
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close menu"
              onClick={closeMenu}
              className="flex items-center justify-center w-11 h-11 text-ink flex-shrink-0"
            >
              <span className="text-2xl leading-none" aria-hidden="true">✕</span>
            </button>
          </div>

          <nav className="px-6 py-8 flex flex-col">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                className="font-display text-4xl font-light text-ink py-2 hover:text-gold transition-colors"
              >
                {item.label}
              </Link>
            ))}

            <div className="h-px bg-gold/40 my-6" />

            <div className="flex flex-col">
              {mobileSecondaryNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMenu}
                  className="block py-3.5 font-mono text-xs uppercase tracking-[0.15em] text-inkMid hover:text-gold transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <Link
              href={lane.href}
              onClick={closeMenu}
              className="mt-10 inline-block w-full text-center px-6 py-4 bg-gold text-ink font-semibold rounded-xl text-base hover:bg-yellow-600 transition-colors"
            >
              {headerCtaLabel}
            </Link>
          </nav>
        </div>
      )}

      <main inert={menuOpen || undefined} className="w-full flex-1">
        {children}
      </main>

      {!isTrialFeedback && (
      <footer
        inert={menuOpen || undefined}
        className="w-full border-t border-warmLine bg-parchment"
      >
        <div className="max-w-6xl mx-auto px-6 md:px-8 py-8 md:py-12">
          {pathname !== "/how-vela-works" && (
            <p className="font-sans text-xs text-inkFaint leading-relaxed mb-6 md:mb-10">
              A note on V&Eacute;LA: it provides personal planning insights based on your roster. It isn&rsquo;t
              medical advice or a substitute for your airline&rsquo;s fatigue-management requirements.{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-inkMid transition-colors">
                Full details &rarr;
              </Link>
            </p>
          )}

          <div className="flex flex-col gap-6 md:grid md:grid-cols-[1.5fr_1fr_1fr_1fr] md:gap-12">
            <div className="md:max-w-[260px]">
              <Logo className="mb-3" />
              <p className="font-sans text-sm text-inkMid leading-relaxed mb-2">
                VÉLA is the rest and recovery app for long-haul cabin crew and flight attendants.
              </p>
              <p className="font-mono text-xs uppercase tracking-[0.15em] text-inkFaint">
                Built by crew, for crew.
              </p>
              <StoreBadges size="footer" className="mt-5" />
            </div>

            {/* On mobile this renders as its own 3-column grid (unchanged from
                before); at md+ it dissolves via `contents` so its three
                FooterColumns become direct children of the outer grid,
                sitting in the three equal columns beside the wider brand
                column. */}
            <div className="grid grid-cols-3 gap-4 md:contents">
              <FooterColumn title="Explore" items={footerExplore} />
              <FooterColumn title="Crew" items={footerCrew} />
              <FooterColumn title="Legal" items={footerLegal} />
            </div>
          </div>

          <div className="mt-6 pt-5 md:mt-12 md:pt-6 border-t border-warmLine flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-inkFaint md:whitespace-nowrap">
              &copy; {new Date().getFullYear()} V&Eacute;LA &middot; Vela4Crew Inc., 131 Continental Dr, Suite 305, Newark, DE 19713, USA
            </p>
            <a
              href="https://www.instagram.com/velaforcrew"
              target="_blank"
              rel="noreferrer"
              className="font-mono text-xs uppercase tracking-[0.15em] text-inkFaint hover:text-gold transition-colors md:whitespace-nowrap"
            >
              Instagram
            </a>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
