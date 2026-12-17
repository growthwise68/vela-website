"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";

type Step = "intro" | "q1" | "q2" | "q3" | "q4" | "q5" | "q6" | "q7" | "q7b" | "thanks";

type Answers = {
  flying: string | null;
  usefulness: number | null;
  most_helpful: string | null;
  roster_fit: number | null;
  frustrations_or_missing: string;
  nps: number | null;
  intent: string | null;
  change_mind: string;
};

const EMPTY_ANSWERS: Answers = {
  flying: null,
  usefulness: null,
  most_helpful: null,
  roster_fit: null,
  frustrations_or_missing: "",
  nps: null,
  intent: null,
  change_mind: "",
};

// Each option's display label can differ from its stored value — the
// stored values are the API's enum contract (src/app/api/trial-feedback/route.ts)
// and must match exactly even when the copy shown to the person changes.
const FLYING_OPTIONS = [
  { label: "Mostly days off or leave", value: "none" },
  { label: "A trip or two", value: "1-2" },
  { label: "A full roster", value: "3+" },
];
const MOST_HELPFUL_OPTIONS = [
  { label: "My personal rest plan (when to sleep, eat, etc.)", value: "rest_plan" },
  { label: "Understanding why my body feels the way it does", value: "understanding" },
  { label: "My wellness score", value: "wellness_score" },
  { label: "Knowing where my body clock is at", value: "body_clock" },
  { label: "Honestly, I haven't used it much", value: "not_used" },
];
const INTENT_OPTIONS = [
  { label: "Yes, it's packed", value: "continue" },
  { label: "Still deciding", value: "unsure" },
  { label: "Probably not", value: "wont_continue" },
];

const TEXT_MAX = 2000;
const ADVANCE_DELAY_MS = 300;

function getSteps(answers: Answers): Step[] {
  const steps: Step[] = ["intro", "q1", "q2", "q3", "q4", "q5", "q6", "q7"];
  if (answers.intent === "unsure" || answers.intent === "wont_continue") {
    steps.push("q7b");
  }
  steps.push("thanks");
  return steps;
}

function RatingRow({
  value,
  onChange,
  min,
  max,
  minLabel,
  maxLabel,
}: {
  value: number | null;
  onChange: (v: number) => void;
  min: number;
  max: number;
  minLabel: string;
  maxLabel: string;
}) {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2 mb-3">
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} out of ${max}`}
            aria-pressed={value === n}
            className={`min-w-[44px] min-h-[44px] px-3 rounded-full font-mono text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
              value === n
                ? "bg-gold text-ink font-semibold motion-safe:animate-[tfSelectPulse_0.3s_ease-out]"
                : "border border-warmLine text-inkMid hover:border-gold"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.1em] text-inkFaint">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

/**
 * 0–10 NPS scale: one row of 11 at >=400px, two rows (6 + 5) below that.
 * Buttons are grid-cell-relative (aspect-square, w-full) rather than a fixed
 * pixel size, so they scale down just enough to fit 11 across at ~400px and
 * scale back up on anything roomier — a fixed min-width can't do both. The
 * endpoint labels are one caption line below the whole grid rather than
 * sitting under 0 and 10 individually, so they read correctly regardless of
 * whether the grid is wrapped into two rows or not.
 */
function NpsRow({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const nums = Array.from({ length: 11 }, (_, i) => i);
  return (
    <div>
      <div className="grid grid-cols-6 min-[400px]:grid-cols-11 gap-x-1.5 gap-y-2">
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} out of 10`}
            aria-pressed={value === n}
            className={`aspect-square w-full min-w-[28px] rounded-full font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
              value === n
                ? "bg-gold text-ink font-semibold motion-safe:animate-[tfSelectPulse_0.3s_ease-out]"
                : "border border-warmLine text-inkMid hover:border-gold"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center font-mono text-[11px] uppercase tracking-[0.1em] text-inkFaint">
        0 = Not likely · 10 = I already have
      </p>
    </div>
  );
}

function ChoiceRow({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full min-h-[44px] px-5 py-3 rounded-xl text-left font-sans text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
        selected
          ? "bg-gold text-ink font-semibold motion-safe:animate-[tfSelectPulse_0.3s_ease-out]"
          : "border border-warmLine text-inkMid hover:border-gold"
      }`}
    >
      {label}
    </button>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h1 className="font-display text-xl md:text-2xl font-light text-ink mb-2 leading-snug">{children}</h1>;
}

function Subtext({ children }: { children: React.ReactNode }) {
  return <p className="font-sans text-sm text-inkMid mb-4 leading-snug">{children}</p>;
}

function BottomNav({
  onBack,
  onSkip,
  showSkip,
  onNext,
  nextLabel = "Continue",
  nextDisabled = false,
}: {
  onBack: () => void;
  onSkip?: () => void;
  showSkip: boolean;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
}) {
  return (
    <div className="mt-auto sticky bottom-0 flex-shrink-0 bg-cream pt-4 flex items-center justify-between gap-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] px-2 font-mono text-xs uppercase tracking-[0.15em] text-inkFaint transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        ← Back
      </button>
      <div className="flex items-center gap-5">
        {showSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[44px] px-2 font-mono text-xs uppercase tracking-[0.15em] text-inkFaint transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Skip
          </button>
        )}
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className="min-h-[44px] px-6 rounded-xl bg-gold font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition-all hover:bg-yellow-600 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
          >
            {nextLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function TrialFeedbackClient({
  initialEmail,
  initialPlatform,
  initialPlan,
}: {
  initialEmail: string | null;
  initialPlatform: string | null;
  initialPlan: string | null;
}) {
  const [email] = useState(initialEmail);
  const [platform] = useState(initialPlatform);
  const [plan] = useState(initialPlan);
  const [step, setStep] = useState<Step>("intro");
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    contentRef.current?.focus({ preventScroll: true });
  }, [step]);

  async function finish() {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/trial-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, platform, plan, ...answersRef.current }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSaveError(typeof data.error === "string" ? data.error : "Something went wrong. Please try again.");
        setSaving(false);
        return;
      }
      setSaving(false);
      setStep("thanks");
    } catch {
      setSaveError("Couldn't reach the server. Please try again.");
      setSaving(false);
    }
  }

  function advance() {
    const steps = getSteps(answersRef.current);
    const idx = steps.indexOf(step);
    const next = steps[idx + 1];
    if (!next) return;
    if (next === "thanks") {
      finish();
    } else {
      setStep(next);
    }
  }

  function goBack() {
    const steps = getSteps(answersRef.current);
    const idx = steps.indexOf(step);
    const prev = steps[idx - 1];
    if (prev) setStep(prev);
  }

  function selectAndAdvance(mutate: () => void) {
    mutate();
    window.setTimeout(advance, ADVANCE_DELAY_MS);
  }

  const steps = getSteps(answers);
  const questionSteps = steps.filter((s) => s !== "intro" && s !== "thanks");
  const progress =
    step === "intro" ? 0 : step === "thanks" ? 100 : ((questionSteps.indexOf(step) + 1) / questionSteps.length) * 100;
  const showProgress = step !== "intro" && step !== "thanks";

  return (
    <div className="h-[100dvh] bg-cream flex flex-col overflow-hidden">
      {/* Small centred wordmark — not a link, so it can't be tapped away
          from the survey mid-flow. */}
      <div className="flex-shrink-0 flex items-center justify-center gap-1.5 pt-3 pb-1">
        <img src="/vela-star.svg" alt="" aria-hidden="true" className="h-[0.85em] w-[0.85em]" />
        <span className="font-display text-base font-medium tracking-tight text-ink">VÉLA</span>
      </div>

      {showProgress && (
        <div className="w-full h-1 bg-warmLine/50 flex-shrink-0">
          <div
            className="h-full bg-gold transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div
        ref={contentRef}
        tabIndex={-1}
        className="flex-1 flex flex-col px-6 pt-5 max-w-xl mx-auto w-full outline-none overflow-y-auto"
      >
      {/* key={step} forces a remount on every step change, which restarts
          the tfScreenIn entrance animation — a plain class toggle wouldn't
          replay since the element itself wouldn't otherwise change. */}
      <div key={step} className="flex-1 flex flex-col motion-safe:animate-[tfScreenIn_0.25s_ease-out_both]">
        {step === "intro" && (
          <div className="flex-1 flex flex-col justify-center text-center">
            <div className="mb-5 flex justify-center motion-safe:animate-[tfStarIn_0.5s_ease-out_both]">
              <img src="/vela-star.svg" alt="" aria-hidden="true" className="h-9 w-9" />
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-light text-ink mb-4 leading-tight">
              Your honest take.
            </h1>
            <div className="mx-auto mb-5 h-px w-10 bg-gold/60" aria-hidden="true" />
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed mb-7 max-w-sm mx-auto">
              Seven quick questions, about two minutes. Don&rsquo;t be polite; I&rsquo;d rather hear it
              straight.
            </p>
            <button
              type="button"
              onClick={() => setStep("q1")}
              className="min-h-[44px] mx-auto px-8 py-3 rounded-xl bg-gold font-mono text-sm font-semibold uppercase tracking-[0.15em] text-ink transition-all hover:bg-yellow-600 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              Let&rsquo;s go
            </button>
          </div>
        )}

        {step === "q1" && (
          <>
            <Heading>What did your two weeks look like?</Heading>
            <div className="flex flex-col gap-3 mt-4 mb-2">
              {FLYING_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt.value}
                  label={opt.label}
                  selected={answers.flying === opt.value}
                  onClick={() => selectAndAdvance(() => setAnswers((p) => ({ ...p, flying: opt.value })))}
                />
              ))}
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q2" && (
          <>
            <Heading>Has VÉLA made your trips feel any easier?</Heading>
            <div className="mt-4">
              <RatingRow
                value={answers.usefulness}
                min={1}
                max={5}
                minLabel="Not yet"
                maxLabel="Noticeably easier"
                onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, usefulness: v })))}
              />
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q3" && (
          <>
            <Heading>What&rsquo;s helped you the most?</Heading>
            <div className="flex flex-col gap-3 mt-4 mb-2">
              {MOST_HELPFUL_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt.value}
                  label={opt.label}
                  selected={answers.most_helpful === opt.value}
                  onClick={() => selectAndAdvance(() => setAnswers((p) => ({ ...p, most_helpful: opt.value })))}
                />
              ))}
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q4" && (
          <>
            <Heading>Did the plans fit around your real roster?</Heading>
            <div className="mt-4">
              <RatingRow
                value={answers.roster_fit}
                min={1}
                max={5}
                minLabel="Not really"
                maxLabel="Spot on"
                onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, roster_fit: v })))}
              />
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q5" && (
          <>
            <Heading>If you could change one thing about VÉLA, what would it be?</Heading>
            <Subtext>
              Something confusing, something missing, something that just didn&rsquo;t work. Nothing&rsquo;s
              too small.
            </Subtext>
            <label htmlFor="q5" className="sr-only">
              If you could change one thing about VÉLA, what would it be?
            </label>
            <textarea
              id="q5"
              rows={4}
              maxLength={TEXT_MAX}
              value={answers.frustrations_or_missing}
              onChange={(e) => setAnswers((p) => ({ ...p, frustrations_or_missing: e.target.value }))}
              placeholder="Tell me like you'd tell a friend in the galley…"
              className="w-full rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q6" && (
          <>
            <Heading>How likely are you to tell a crew friend about VÉLA?</Heading>
            <div className="mt-4">
              <NpsRow
                value={answers.nps}
                onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, nps: v })))}
              />
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q7" && (
          <>
            <Heading>Is VÉLA coming on your next trip?</Heading>
            <Subtext>No wrong answer. This helps me more than you&rsquo;d think.</Subtext>
            <div className="flex flex-col gap-3 mb-2">
              {INTENT_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt.value}
                  label={opt.label}
                  selected={answers.intent === opt.value}
                  onClick={() => selectAndAdvance(() => setAnswers((p) => ({ ...p, intent: opt.value })))}
                />
              ))}
            </div>
            {saveError && (
              <p className="mt-4 text-sm text-coral" role="alert">
                {saveError}
              </p>
            )}
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q7b" && (
          <>
            <Heading>What would make VÉLA worth keeping?</Heading>
            <label htmlFor="q7b" className="sr-only">
              What would make VÉLA worth keeping?
            </label>
            <textarea
              id="q7b"
              rows={4}
              maxLength={TEXT_MAX}
              value={answers.change_mind}
              onChange={(e) => setAnswers((p) => ({ ...p, change_mind: e.target.value }))}
              placeholder="Be as blunt as you like."
              className="w-full rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            {saveError && (
              <p className="mt-4 text-sm text-coral" role="alert">
                {saveError}
              </p>
            )}
            <BottomNav
              onBack={goBack}
              showSkip
              onSkip={advance}
              onNext={advance}
              nextLabel={saving ? "Sending…" : saveError ? "Retry" : "Finish"}
              nextDisabled={saving}
            />
          </>
        )}

        {step === "thanks" && (
          <div className="flex-1 flex flex-col justify-center text-center">
            <div className="mb-5 flex justify-center motion-safe:animate-[tfStarIn_0.5s_ease-out_both]">
              <img src="/vela-star.svg" alt="" aria-hidden="true" className="h-9 w-9" />
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-light text-ink mb-4 leading-tight">
              Thank you, really.
            </h1>
            <div className="mx-auto mb-5 h-px w-10 bg-gold/60" aria-hidden="true" />
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed mb-4 max-w-sm mx-auto">
              I read every answer myself, and I&rsquo;ll let you know what changes because of what you told
              me. Anything else on your mind? Just reply to my email.
            </p>
            <p className="font-display italic text-base text-inkMid mb-7">
              A crew member who got tired of being tired
            </p>
            <Link
              href="/"
              className="font-sans text-base text-gold underline underline-offset-2 hover:opacity-80"
            >
              Back to VÉLA
            </Link>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
