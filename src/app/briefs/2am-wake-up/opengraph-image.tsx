import { ImageResponse } from "next/og";
import { ShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";

export const alt = "2am Wake-Up Guide for Cabin Crew — VÉLA Recovery Brief 001";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default function Image() {
  return new ImageResponse(
    <ShareImage tagline="Recovery Brief 001 — Preparing for a 2am Wake-Up" />,
    { ...size }
  );
}
