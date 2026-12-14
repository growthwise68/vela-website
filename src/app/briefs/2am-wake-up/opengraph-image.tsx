import { ImageResponse } from "next/og";
import { PageShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts, withOptionalFonts } from "@/lib/ogFonts";

export const alt = "2am Wake-Up Guide for Cabin Crew — VÉLA Recovery Brief 001";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(
    <PageShareImage eyebrow="Recovery Brief 001" title="Preparing for a 2am Wake-Up" />,
    withOptionalFonts({ ...size }, fonts)
  );
}
