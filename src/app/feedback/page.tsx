import { FeedbackClient } from "./FeedbackClient";

export default async function FeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const emailParam = params.email;
  const email = typeof emailParam === "string" ? emailParam.trim() : null;

  return <FeedbackClient initialEmail={email || null} />;
}
