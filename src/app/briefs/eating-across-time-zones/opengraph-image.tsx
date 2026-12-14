import { ImageResponse } from "next/og";
import { ShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";

export const alt = "Eating Across Time Zones: Crew Guide — VÉLA Recovery Brief 002";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default function Image() {
  return new ImageResponse(
    <ShareImage tagline="Recovery Brief 002 — Eating Across Time Zones" />,
    { ...size }
  );
}
