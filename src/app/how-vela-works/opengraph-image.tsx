import { ImageResponse } from "next/og";
import { ShareImage, shareImageSize, shareImageContentType } from "@/lib/ogImage";

export const alt = "How VÉLA Works: The Science Behind Your Rest and Recovery Plan";
export const size = shareImageSize;
export const contentType = shareImageContentType;

export default function Image() {
  return new ImageResponse(
    <ShareImage tagline="How VÉLA Works: The Science Behind Your Rest and Recovery Plan" />,
    { ...size }
  );
}
