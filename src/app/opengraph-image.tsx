import { ImageResponse } from "next/og";
import { DefaultShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts, withOptionalFonts } from "@/lib/ogFonts";

export const alt = "VÉLA — Rest and recovery for long-haul crew";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(<DefaultShareImage />, withOptionalFonts({ ...size }, fonts));
}
