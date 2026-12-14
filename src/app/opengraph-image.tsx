import { ImageResponse } from "next/og";
import { ShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";

export const alt = "VÉLA — Rest and recovery for long-haul crew";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default function Image() {
  return new ImageResponse(<ShareImage />, { ...size });
}
