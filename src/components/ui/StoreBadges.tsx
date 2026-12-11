import { APP_STORE_URL, GOOGLE_PLAY_URL } from "@/lib/storeLinks";

/**
 * Official Apple/Google download badges, side by side (stacked on very
 * narrow screens). Both images are the untouched official assets from
 * Apple/Google's own marketing pages — do not recolour, redraw or stretch
 * them; only their rendered height is constrained, width stays intrinsic.
 */
export function StoreBadges({
  id,
  className = "",
  size = "default",
}: {
  id?: string;
  className?: string;
  size?: "default" | "small";
}) {
  const badgeHeight = size === "small" ? "h-8" : "h-11 md:h-12";
  return (
    <div id={id} className={`flex flex-col sm:flex-row items-center gap-3 ${className}`}>
      <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
        <img
          src="/images/badges/app-store-badge.svg"
          alt="Download VÉLA on the App Store"
          width={120}
          height={40}
          className={`${badgeHeight} w-auto`}
        />
      </a>
      <a href={GOOGLE_PLAY_URL} target="_blank" rel="noopener noreferrer" className="inline-flex">
        <img
          src="/images/badges/google-play-badge.png"
          alt="Get VÉLA on Google Play"
          width={646}
          height={250}
          className={`${badgeHeight} w-auto`}
        />
      </a>
    </div>
  );
}
