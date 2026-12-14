import { ImageResponse } from "next/og";
import { PageShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts, withOptionalFonts } from "@/lib/ogFonts";

export const alt = "Eating Across Time Zones: Crew Guide — VÉLA Recovery Brief 002";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(
    <PageShareImage eyebrow="Recovery Brief 002" title="Eating Across Time Zones" />,
    withOptionalFonts({ ...size }, fonts)
  );
}
