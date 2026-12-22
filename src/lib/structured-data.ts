import { PRICES_USD_CENTS } from "./pricing";
import { APP_STORE_URL, GOOGLE_PLAY_URL } from "./storeLinks";
import { FOUNDING_CLOSES_ISO } from "./foundingCrew";

const SITE = "https://velaforcrew.com";

export const organization = {
  "@type": "Organization",
  name: "VÉLA",
  alternateName: ["VÉLA for Crew", "Vela for Crew", "Vela4Crew"],
  legalName: "Vela4Crew Inc.",
  description:
    "VÉLA is the rest and recovery app for long-haul cabin crew and flight attendants. It reads your roster and plans your sleep, light, caffeine and meals across every duty, layover and day off, so you stop starting every trip already exhausted.",
  url: SITE,
  logo: `${SITE}/vela-icon.svg`,
  address: {
    "@type": "PostalAddress",
    streetAddress: "131 Continental Dr, Suite 305",
    addressLocality: "Newark",
    addressRegion: "DE",
    postalCode: "19713",
    addressCountry: "US",
  },
  sameAs: ["https://www.instagram.com/velaforcrew", APP_STORE_URL, GOOGLE_PLAY_URL],
};

const CORE_OFFERS = [
  {
    "@type": "Offer",
    name: "VÉLA Core — Monthly",
    price: (PRICES_USD_CENTS.monthly / 100).toFixed(2),
    priceCurrency: "USD",
    description: "Full access to VÉLA Core, billed monthly. Includes a 14-day free trial.",
  },
  {
    "@type": "Offer",
    name: "VÉLA Core — Annual",
    price: (PRICES_USD_CENTS.annual / 100).toFixed(2),
    priceCurrency: "USD",
    description: "Full access to VÉLA Core, billed annually. Includes a 14-day free trial.",
  },
];

const FOUNDING_OFFER = {
  "@type": "Offer",
  name: "Founding Crew — Annual",
  price: (PRICES_USD_CENTS.foundingAnnual / 100).toFixed(2),
  priceCurrency: "USD",
  description:
    "Founding Crew annual plan, locked in for as long as you stay subscribed. Includes a 14-day free trial.",
  priceValidUntil: FOUNDING_CLOSES_ISO,
  availability: "https://schema.org/LimitedAvailability",
};

// Pass the already-computed foundingActive flag in from the page (see
// src/lib/foundingCrew.ts) rather than checking the date in here — this
// keeps the function a pure function of its input, so a server-rendered
// page and its client-hydrated counterpart can share one value instead of
// each evaluating "now" independently and risking a hydration mismatch
// right around the cutover.
export function getMobileApplication(foundingActive: boolean) {
  return {
    "@type": "MobileApplication",
    name: "VÉLA",
    alternateName: ["VÉLA for Crew", "Vela for Crew", "Vela4Crew"],
    description:
      "VÉLA is the rest and recovery app for long-haul cabin crew and flight attendants. It reads your roster and plans your sleep, light, caffeine and meals across every duty, layover and day off, so you stop starting every trip already exhausted.",
    applicationCategory: "HealthApplication",
    operatingSystem: "iOS, Android",
    url: SITE,
    installUrl: [APP_STORE_URL, GOOGLE_PLAY_URL],
    downloadUrl: [APP_STORE_URL, GOOGLE_PLAY_URL],
    publisher: organization,
    offers: foundingActive ? [...CORE_OFFERS, FOUNDING_OFFER] : CORE_OFFERS,
  };
}
