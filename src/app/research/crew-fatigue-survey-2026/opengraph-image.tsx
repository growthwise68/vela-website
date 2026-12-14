import { ImageResponse } from "next/og";
import { PageShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts, withOptionalFonts } from "@/lib/ogFonts";

export const alt = "What 100+ Cabin Crew Told Us About Fatigue: 2026 Survey Results";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(
    <PageShareImage
      eyebrow="Crew Survey 2026"
      title="What 100+ Cabin Crew Told Us About Fatigue"
      titleSize={60}
    />,
    withOptionalFonts({ ...size }, fonts)
  );
}
