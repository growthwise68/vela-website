import { ImageResponse } from "next/og";
import { PageShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";
import { loadShareImageFonts, withOptionalFonts } from "@/lib/ogFonts";

export const alt = "How VÉLA Works: The Science Behind Your Rest and Recovery Plan";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default async function Image() {
  const fonts = await loadShareImageFonts();
  return new ImageResponse(
    <PageShareImage
      eyebrow="The Science"
      title="The Science Behind Your Rest and Recovery Plan"
      titleSize={60}
    />,
    withOptionalFonts({ ...size }, fonts)
  );
}
