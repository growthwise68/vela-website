"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";

type Step = "intro" | "q1" | "q2" | "q3" | "q4" | "q5" | "q6" | "q7" | "q8" | "q8b" | "q9" | "thanks";

type Answers = {
  flying: string | null;
  usefulness: number | null;
  features_used: string[];
  roster_fit: number | null;
  love_or_wish: string;
  frustrations: string;
  nps: number | null;
  intent: string | null;
  change_mind: string;
  can_contact: boolean | null;
  wants_chat: boolean;
};

const EMPTY_ANSWERS: Answers = {
  flying: null,
  usefulness: null,
  features_used: [],
  roster_fit: null,
  love_or_wish: "",
  frustrations: "",
  nps: null,
  intent: null,
  change_mind: "",
  can_contact: null,
  wants_chat: false,
};

const FLYING_OPTIONS = ["None", "1–2 trips", "3 or more"];
const FEATURES_OPTIONS = [
  "Rest Plan (sleep, meals, caffeine)",
  "Duty Prep",
  "Insights (body clock vs local time)",
  "Wellness score",
  "Adding my roster",
  "I haven't really used it",
];
const NONE_USED = "I haven't really used it";
const INTENT_OPTIONS = ["Continue with VÉLA", "Not sure yet", "Won't continue"];

const ADVANCE_DELAY_MS = 300;

function getSteps(answers: Answers): Step[] {
  const steps: Step[] = ["intro", "q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"];
  if (answers.intent === "Not sure yet" || answers.intent === "Won't continue") {
    steps.push("q8b");
  }
  steps.push("q9", "thanks");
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

function ChipButton({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`min-h-[44px] px-4 py-2 rounded-full font-sans text-sm text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
        selected ? "bg-gold text-ink font-semibold" : "border border-warmLine text-inkMid hover:border-gold"
      }`}
    >
      {label}
    </button>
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
  return <h1 className="font-display text-xl md:text-2xl font-light text-ink mb-5 leading-snug">{children}</h1>;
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
    <div className="mt-auto pt-6 flex items-center justify-between gap-4">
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

  function toggleFeature(label: string) {
    setAnswers((prev) => {
      let next = prev.features_used.includes(label)
        ? prev.features_used.filter((l) => l !== label)
        : [...prev.features_used, label];
      if (label === NONE_USED && next.includes(NONE_USED)) {
        next = [NONE_USED];
      } else if (label !== NONE_USED) {
        next = next.filter((l) => l !== NONE_USED);
      }
      return { ...prev, features_used: next };
    });
  }

  const steps = getSteps(answers);
  const questionSteps = steps.filter((s) => s !== "intro" && s !== "thanks");
  const progress =
    step === "intro" ? 0 : step === "thanks" ? 100 : ((questionSteps.indexOf(step) + 1) / questionSteps.length) * 100;
  const showProgress = step !== "intro" && step !== "thanks";

  return (
    <div className="h-screen bg-cream flex flex-col overflow-hidden">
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
        className="flex-1 flex flex-col px-6 py-6 max-w-xl mx-auto w-full outline-none overflow-y-auto"
      >
        {step === "intro" && (
          <div className="flex-1 flex flex-col justify-center text-center">
            <h1 className="font-display text-3xl md:text-4xl font-light text-ink mb-5 leading-tight">
              Two weeks with VÉLA.
            </h1>
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed mb-8 max-w-sm mx-auto">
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
            <Heading>Which parts have you used?</Heading>
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-inkFaint -mt-4 mb-4">Pick any</p>
            <div className="flex flex-wrap gap-2 mb-2">
              {FEATURES_OPTIONS.map((opt) => (
                <ChipButton
                  key={opt}
                  label={opt}
                  selected={answers.features_used.includes(opt)}
                  onClick={() => toggleFeature(opt)}
                />
              ))}
            </div>
            <BottomNav onBack={goBack} showSkip={false} onNext={advance} />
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
            <Heading>What&rsquo;s one thing you love, or wish VÉLA did?</Heading>
            <label htmlFor="q5" className="sr-only">
              What&rsquo;s one thing you love, or wish VÉLA did?
            </label>
            <textarea
              id="q5"
              rows={4}
              value={answers.love_or_wish}
              onChange={(e) => setAnswers((p) => ({ ...p, love_or_wish: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q6" && (
          <>
            <Heading>What&rsquo;s been confusing, frustrating or just didn&rsquo;t work?</Heading>
            <label htmlFor="q6" className="sr-only">
              What&rsquo;s been confusing, frustrating or just didn&rsquo;t work?
            </label>
            <textarea
              id="q6"
              rows={4}
              value={answers.frustrations}
              onChange={(e) => setAnswers((p) => ({ ...p, frustrations: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q7" && (
          <>
            <Heading>How likely are you to recommend VÉLA to a crew friend?</Heading>
            <RatingRow
              value={answers.nps}
              min={0}
              max={10}
              minLabel="Not at all likely"
              maxLabel="Extremely likely"
              onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, nps: v })))}
            />
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q8" && (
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
            <BottomNav onBack={goBack} showSkip={false} />
          </>
        )}

        {step === "q8b" && (
          <>
            <Heading>What would change your mind?</Heading>
            <label htmlFor="q8b" className="sr-only">
              What would change your mind?
            </label>
            <textarea
              id="q8b"
              rows={4}
              value={answers.change_mind}
              onChange={(e) => setAnswers((p) => ({ ...p, change_mind: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q9" && (
          <>
            <Heading>Can we reach out about your answers?</Heading>
            <div className="flex flex-col gap-3 mb-2">
              {["Yes", "No"].map((opt) => {
                const val = opt === "Yes";
                return (
                  <ChoiceRow
                    key={opt}
                    label={opt}
                    selected={answers.can_contact === val}
                    onClick={() =>
                      setAnswers((p) => ({
                        ...p,
                        can_contact: val,
                        wants_chat: val ? p.wants_chat : false,
                      }))
                    }
                  />
                );
              })}
            </div>

            {answers.can_contact === true && (
              <div className="flex items-start gap-3 mt-3">
                <input
                  id="q9-chat"
                  type="checkbox"
                  checked={answers.wants_chat}
                  onChange={(e) => setAnswers((p) => ({ ...p, wants_chat: e.target.checked }))}
                  className="mt-1 h-5 w-5 shrink-0 accent-gold"
                />
                <label htmlFor="q9-chat" className="text-sm leading-snug text-inkMid">
                  I&rsquo;m up for a 15-minute chat.
                </label>
              </div>
            )}

            {saveError && (
              <p className="mt-4 text-sm text-coral" role="alert">
                {saveError}
              </p>
            )}

            <BottomNav
              onBack={goBack}
              showSkip={false}
              onNext={advance}
              nextLabel={saving ? "Sending…" : saveError ? "Retry" : "Finish"}
              nextDisabled={saving || answers.can_contact === null}
            />
          </>
        )}

        {step === "thanks" && (
          <div className="flex-1 flex flex-col justify-center text-center">
            <h1 className="font-display text-3xl md:text-4xl font-light text-ink mb-5 leading-tight">
              Thank you.
            </h1>
            <p className="font-sans text-base md:text-lg text-inkMid leading-relaxed mb-8 max-w-sm mx-auto">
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
