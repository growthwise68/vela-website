import React from "react";
import { APP_STORE_URL, GOOGLE_PLAY_URL } from "@/lib/storeLinks";

/**
 * Official Apple/Google download badges. Both source images are the
 * untouched official assets from Apple/Google's own marketing pages (the
 * Google one is cropped to its content bounds only, to remove Google's
 * built-in transparent margin — no pixels inside either badge are redrawn).
 *
 * "default": side by side on sm+/stacked on narrow screens, height-only
 * constrained, width stays intrinsic to each image's own aspect ratio.
 * "footer": stacked vertically, both forced into an identical fixed box
 * so their edges line up exactly — see the size="footer" branch below.
 */
export function StoreBadges({
  id,
  className = "",
  size = "default",
}: {
  id?: string;
  className?: string;
  size?: "default" | "footer";
}) {
  // "footer": both badges forced to an identical box (140x44 mobile,
  // 150x48 desktop) so their edges line up exactly when stacked — the
  // two source images don't share a native aspect ratio, so this fills
  // each box edge-to-edge rather than preserving intrinsic proportions.
  if (size === "footer") {
    return (
      <div id={id} className={`flex flex-col items-start gap-2.5 ${className}`}>
        <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
          <img
            src="/images/badges/app-store-badge.svg"
            alt="Download VÉLA on the App Store"
            width={150}
            height={48}
            className="w-[140px] h-11 md:w-[150px] md:h-12"
          />
        </a>
        <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
          <img
            src="/images/badges/google-play-badge.png"
            alt="Get VÉLA on Google Play"
            width={150}
            height={48}
            className="w-[140px] h-11 md:w-[150px] md:h-12"
          />
        </a>
      </div>
    );
  }

  return (
    <div id={id} className={`flex flex-col sm:flex-row items-center gap-3 ${className}`}>
      <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
        <img
          src="/images/badges/app-store-badge.svg"
          alt="Download VÉLA on the App Store"
          width={120}
          height={40}
          className="h-11 md:h-12 w-auto"
        />
      </a>
      <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
        <img
          src="/images/badges/google-play-badge.png"
          alt="Get VÉLA on Google Play"
          width={564}
          height={168}
          className="h-11 md:h-12 w-auto"
        />
      </a>
    </div>
  );
}
