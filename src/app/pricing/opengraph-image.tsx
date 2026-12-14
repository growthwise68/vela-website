import { ImageResponse } from "next/og";
import { PageShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts, withOptionalFonts } from "@/lib/ogFonts";

export const alt = "Pricing and Free Trial — VÉLA";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(
    <PageShareImage eyebrow="Pricing" title="Pricing and Free Trial" />,
    withOptionalFonts({ ...size }, fonts)
  );
}
