import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trial Feedback",
  robots: { index: false, follow: false },
};

export default function TrialFeedbackLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
