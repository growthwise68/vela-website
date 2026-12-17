import { TrialFeedbackClient } from "./TrialFeedbackClient";

function readParam(
  params: { [key: string]: string | string[] | undefined },
  key: string,
  allowed?: string[]
): string | null {
  const raw = params[key];
  const value = typeof raw === "string" ? raw.trim() : null;
  if (!value) return null;
  if (allowed && !allowed.includes(value.toLowerCase())) return null;
  return allowed ? value.toLowerCase() : value;
}

export default async function TrialFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const email = readParam(params, "email");
  const platform = readParam(params, "platform", ["ios", "android"]);
  const plan = readParam(params, "plan", ["monthly", "annual", "founding"]);

  return <TrialFeedbackClient initialEmail={email} initialPlatform={platform} initialPlan={plan} />;
}
