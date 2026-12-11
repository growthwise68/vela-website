"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";

type Step = "intro" | "q1" | "q2" | "q3" | "q4" | "q5" | "q6" | "q7" | "q7b" | "thanks";

type Answers = {
  flying: string | null;
  usefulness: number | null;
  most_used: string | null;
  roster_fit: number | null;
  frustrations_or_missing: string;
  nps: number | null;
  intent: string | null;
  change_mind: string;
};

const EMPTY_ANSWERS: Answers = {
  flying: null,
  usefulness: null,
  most_used: null,
  roster_fit: null,
  frustrations_or_missing: "",
  nps: null,
  intent: null,
  change_mind: "",
};

const FLYING_OPTIONS = ["None", "1–2 trips", "3 or more"];
const MOST_USED_OPTIONS = [
  "Rest Plan (sleep, meals, caffeine)",
  "Duty Prep",
  "Insights (body clock vs local time)",
  "Wellness score",
  "Adding my roster",
  "I haven't really used it",
];
const INTENT_OPTIONS = ["Continue with VÉLA", "Not sure yet", "Won't continue"];

const TEXT_MAX = 2000;
const ADVANCE_DELAY_MS = 300;

function getSteps(answers: Answers): Step[] {
  const steps: Step[] = ["intro", "q1", "q2", "q3", "q4", "q5", "q6", "q7"];
  if (answers.intent === "Not sure yet" || answers.intent === "Won't continue") {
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
                ? "bg-gold text-ink font-semibold"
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
 * scale back up on anything roomier — a fixed min-width can't do both.
 * "Not at all likely"/"Extremely likely" sit directly under 0 and 10 (as
 * their own grid cell's second row) so they stay correctly placed whichever
 * row 10 ends up wrapping to.
 */
function NpsRow({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const nums = Array.from({ length: 11 }, (_, i) => i);
  return (
    <div className="grid grid-cols-6 min-[400px]:grid-cols-11 gap-x-1.5 gap-y-2 items-start">
      {nums.map((n) => (
        <div key={n} className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} out of 10`}
            aria-pressed={value === n}
            className={`aspect-square w-full min-w-[28px] rounded-full font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
              value === n
                ? "bg-gold text-ink font-semibold"
                : "border border-warmLine text-inkMid hover:border-gold"
            }`}
          >
            {n}
          </button>
          {n === 0 && (
            <span className="font-mono text-[8px] uppercase tracking-[0.03em] text-inkFaint text-center leading-tight">
              Not at all likely
            </span>
          )}
          {n === 10 && (
            <span className="font-mono text-[8px] uppercase tracking-[0.03em] text-inkFaint text-center leading-tight">
              Extremely likely
            </span>
          )}
        </div>
      ))}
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
        selected ? "bg-gold text-ink font-semibold" : "border border-warmLine text-inkMid hover:border-gold"
      }`}
    >
      {label}
    </button>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h1 className="font-display text-xl md:text-2xl font-light text-ink mb-4 leading-snug">{children}</h1>;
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
            className="min-h-[44px] px-6 rounded-xl bg-gold font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition-opacity hover:bg-yellow-600 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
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
        {step === "intro" && (
          <div className="flex-1 flex flex-col justify-center text-center">
            <h1 className="font-display text-3xl md:text-4xl font-light text-ink mb-4 leading-tight">
              Two weeks with VÉLA.
            </h1>
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed mb-7 max-w-sm mx-auto">
              Your honest take. About 2 minutes, mostly quick taps.
            </p>
            <button
              type="button"
              onClick={() => setStep("q1")}
              className="min-h-[44px] mx-auto px-8 py-3 rounded-xl bg-gold font-mono text-sm font-semibold uppercase tracking-[0.15em] text-ink transition-all hover:bg-yellow-600 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              Start
            </button>
          </div>
        )}

        {step === "q1" && (
          <>
            <Heading>How much did you fly during your trial?</Heading>
            <div className="flex flex-col gap-3 mb-2">
              {FLYING_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt}
                  label={opt}
                  selected={answers.flying === opt}
                  onClick={() => selectAndAdvance(() => setAnswers((p) => ({ ...p, flying: opt })))}
                />
              ))}
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q2" && (
          <>
            <Heading>How useful has VÉLA been for you so far?</Heading>
            <RatingRow
              value={answers.usefulness}
              min={1}
              max={5}
              minLabel="Not useful"
              maxLabel="Very useful"
              onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, usefulness: v })))}
            />
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q3" && (
          <>
            <Heading>Which part of VÉLA have you used most?</Heading>
            <div className="flex flex-col gap-3 mb-2">
              {MOST_USED_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt}
                  label={opt}
                  selected={answers.most_used === opt}
                  onClick={() => selectAndAdvance(() => setAnswers((p) => ({ ...p, most_used: opt })))}
                />
              ))}
            </div>
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q4" && (
          <>
            <Heading>How well did VÉLA fit around your actual roster?</Heading>
            <RatingRow
              value={answers.roster_fit}
              min={1}
              max={5}
              minLabel="Not at all"
              maxLabel="Perfectly"
              onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, roster_fit: v })))}
            />
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q5" && (
          <>
            <Heading>What&rsquo;s been confusing, frustrating, or missing?</Heading>
            <label htmlFor="q5" className="sr-only">
              What&rsquo;s been confusing, frustrating, or missing?
            </label>
            <textarea
              id="q5"
              rows={4}
              maxLength={TEXT_MAX}
              value={answers.frustrations_or_missing}
              onChange={(e) => setAnswers((p) => ({ ...p, frustrations_or_missing: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q6" && (
          <>
            <Heading>How likely are you to recommend VÉLA to a crew friend?</Heading>
            <NpsRow value={answers.nps} onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, nps: v })))} />
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q7" && (
          <>
            <Heading>After your trial, what are you likely to do?</Heading>
            <div className="flex flex-col gap-3 mb-2">
              {INTENT_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt}
                  label={opt}
                  selected={answers.intent === opt}
                  onClick={() => selectAndAdvance(() => setAnswers((p) => ({ ...p, intent: opt })))}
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
            <Heading>What would change your mind?</Heading>
            <label htmlFor="q7b" className="sr-only">
              What would change your mind?
            </label>
            <textarea
              id="q7b"
              rows={4}
              maxLength={TEXT_MAX}
              value={answers.change_mind}
              onChange={(e) => setAnswers((p) => ({ ...p, change_mind: e.target.value }))}
              placeholder="One sentence is enough…"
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
            <h1 className="font-display text-3xl md:text-4xl font-light text-ink mb-4 leading-tight">
              Thank you.
            </h1>
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed mb-7 max-w-sm mx-auto">
              I read every one. You&rsquo;ll hear back about what changes because of what you told me.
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
  );
}
