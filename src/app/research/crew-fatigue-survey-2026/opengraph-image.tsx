import { ImageResponse } from "next/og";
import { ShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";

export const alt = "What 100+ Cabin Crew Told Us About Fatigue: 2026 Survey Results";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default function Image() {
  return new ImageResponse(
    <ShareImage tagline="What 100+ Cabin Crew Told Us About Fatigue — 2026 Survey" />,
    { ...size }
  );
}
