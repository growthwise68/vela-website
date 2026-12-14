import { ImageResponse } from "next/og";
import { DefaultShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts } from "@/lib/ogFonts";

export const alt = "VÉLA — Rest and recovery for long-haul crew";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(<DefaultShareImage />, { ...size, fonts });
}
