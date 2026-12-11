"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Step = "intro" | "q1" | "q2" | "q3" | "q4" | "q5" | "q6" | "q7" | "q8" | "q8b" | "q9" | "thanks";

type Answers = {
  q2_used: string[];
  q1_useful: number | null;
  q3_roster_fit: number | null;
  q4_love: string;
  q5_frustrating: string;
  q6_wish: string;
  q7_recommend: number | null;
  q8_after_trial: string | null;
  q8_follow_up: string;
  q9_contact_ok: boolean | null;
  q9_chat_ok: boolean;
};

const EMPTY_ANSWERS: Answers = {
  q1_useful: null,
  q2_used: [],
  q3_roster_fit: null,
  q4_love: "",
  q5_frustrating: "",
  q6_wish: "",
  q7_recommend: null,
  q8_after_trial: null,
  q8_follow_up: "",
  q9_contact_ok: null,
  q9_chat_ok: false,
};

const USED_OPTIONS = [
  "Sleep plan",
  "Light & caffeine timing",
  "Meal timing",
  "Pre-flight guides",
  "Wellness score",
  "I haven't really used it",
];
const NONE_USED = "I haven't really used it";

const AFTER_TRIAL_OPTIONS = ["Continue with VÉLA", "Not sure yet", "I won't continue"];

const ADVANCE_DELAY_MS = 350;

function getSteps(answers: Answers): Step[] {
  const steps: Step[] = ["intro", "q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8"];
  if (answers.q8_after_trial === "Not sure yet" || answers.q8_after_trial === "I won't continue") {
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
      <div className="flex flex-wrap justify-center gap-2 mb-4">
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} out of ${max}`}
            aria-pressed={value === n}
            className={`min-w-12 min-h-12 px-3 rounded-full font-mono text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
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
      className={`min-h-12 px-4 py-2 rounded-full font-sans text-sm text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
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
      className={`w-full min-h-12 px-5 py-3 rounded-xl text-left font-sans text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
        selected ? "bg-gold text-ink font-semibold" : "border border-warmLine text-inkMid hover:border-gold"
      }`}
    >
      {label}
    </button>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h1 className="font-display text-2xl md:text-3xl font-light text-ink mb-6 leading-snug">{children}</h1>;
}

function BottomNav({
  onBack,
  showBack,
  onSkip,
  showSkip,
  onNext,
  nextLabel = "Continue",
  nextDisabled = false,
}: {
  onBack: () => void;
  showBack: boolean;
  onSkip?: () => void;
  showSkip: boolean;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
}) {
  return (
    <div className="mt-auto pt-10 flex items-center justify-between gap-4">
      <button
        type="button"
        onClick={onBack}
        className={`min-h-12 px-2 font-mono text-xs uppercase tracking-[0.15em] text-inkFaint transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
          showBack ? "" : "invisible"
        }`}
      >
        ← Back
      </button>
      <div className="flex items-center gap-5">
        {showSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="min-h-12 px-2 font-mono text-xs uppercase tracking-[0.15em] text-inkFaint transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            Skip
          </button>
        )}
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            className="min-h-12 px-6 rounded-xl bg-gold font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition-opacity hover:bg-yellow-600 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
          >
            {nextLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function FeedbackClient({ initialEmail }: { initialEmail: string | null }) {
  const [id] = useState<string>(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())
  );
  const [email] = useState(initialEmail);
  const [step, setStep] = useState<Step>("intro");
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [honeypot, setHoneypot] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const hasQ1Ref = useRef(false);
  useEffect(() => {
    hasQ1Ref.current = answers.q1_useful !== null;
  }, [answers.q1_useful]);

  const completedRef = useRef(false);

  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    contentRef.current?.focus({ preventScroll: true });
  }, [step]);

  // Exit-save: if someone leaves after answering Q1 but before finishing,
  // fire a best-effort beacon so the answers aren't lost. Never fires after
  // a successful final submit (completedRef).
  useEffect(() => {
    function handleExit() {
      if (!hasQ1Ref.current || completedRef.current) return;
      const payload = { id, email, completed: false, hp: "", ...answersRef.current };
      try {
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        navigator.sendBeacon("/api/feedback", blob);
      } catch {
        /* best effort only */
      }
    }
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") handleExit();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", handleExit);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", handleExit);
    };
  }, [id, email]);

  async function submit(completed: boolean): Promise<boolean> {
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, email, completed, hp: honeypot, ...answersRef.current }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setSaveError(
          typeof data.error === "string" ? data.error : "Something went wrong. Please try again."
        );
        return false;
      }
      return true;
    } catch {
      setSaveError("Couldn't reach the server. Please try again.");
      return false;
    }
  }

  async function finish() {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    const ok = await submit(true);
    setSaving(false);
    if (ok) {
      completedRef.current = true;
      setStep("thanks");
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
    if (prev && prev !== "intro") setStep(prev);
  }

  function selectAndAdvance(mutate: () => void) {
    mutate();
    window.setTimeout(advance, ADVANCE_DELAY_MS);
  }

  function toggleUsed(label: string) {
    setAnswers((prev) => {
      let next = prev.q2_used.includes(label)
        ? prev.q2_used.filter((l) => l !== label)
        : [...prev.q2_used, label];
      if (label === NONE_USED && next.includes(NONE_USED)) {
        next = [NONE_USED];
      } else if (label !== NONE_USED) {
        next = next.filter((l) => l !== NONE_USED);
      }
      return { ...prev, q2_used: next };
    });
  }

  const steps = getSteps(answers);
  const questionSteps = steps.filter((s) => s !== "intro" && s !== "thanks");
  const progress =
    step === "intro" ? 0 : step === "thanks" ? 100 : ((questionSteps.indexOf(step) + 1) / questionSteps.length) * 100;

  const showProgress = step !== "intro" && step !== "thanks";

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Honeypot — invisible and unreachable by keyboard/screen reader; a
          filled value marks the submission as a bot and is dropped server-side. */}
      <input
        type="text"
        name="company"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden"
      />

      {showProgress && (
        <div className="w-full h-1 bg-warmLine/50">
          <div
            className="h-full bg-gold transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div
        ref={contentRef}
        tabIndex={-1}
        className="flex-1 flex flex-col px-6 py-10 md:py-16 max-w-xl mx-auto w-full outline-none"
      >
        {step === "intro" && (
          <div className="flex-1 flex flex-col justify-center text-center">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold font-semibold mb-5">
              Two weeks with VÉLA
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-6 leading-tight">
              Your honest take.
            </h1>
            <p className="font-sans text-lg text-inkMid leading-relaxed mb-10 max-w-md mx-auto">
              About 2 minutes. Mostly quick taps, and I read every answer. Your answers shape what comes
              next.
            </p>
            <button
              type="button"
              onClick={() => setStep("q1")}
              className="min-h-12 mx-auto px-8 py-3.5 rounded-xl bg-gold font-mono text-sm font-semibold uppercase tracking-[0.15em] text-ink transition-all hover:bg-yellow-600 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
            >
              Start
            </button>
            <p className="mt-6 font-sans text-sm text-inkFaint">
              Your answers are only used to improve VÉLA. Skip anything you&rsquo;d rather not answer.
            </p>
          </div>
        )}

        {step === "q1" && (
          <>
            <Heading>How useful has VÉLA been for you so far?</Heading>
            <RatingRow
              value={answers.q1_useful}
              min={1}
              max={5}
              minLabel="Not useful"
              maxLabel="Very useful"
              onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, q1_useful: v })))}
            />
            <BottomNav onBack={goBack} showBack={false} showSkip={false} />
          </>
        )}

        {step === "q2" && (
          <>
            <Heading>Which parts have you used?</Heading>
            <div className="flex flex-wrap gap-2 mb-2">
              {USED_OPTIONS.map((opt) => (
                <ChipButton
                  key={opt}
                  label={opt}
                  selected={answers.q2_used.includes(opt)}
                  onClick={() => toggleUsed(opt)}
                />
              ))}
            </div>
            <BottomNav
              onBack={goBack}
              showBack
              showSkip
              onSkip={advance}
              onNext={advance}
            />
          </>
        )}

        {step === "q3" && (
          <>
            <Heading>How well did VÉLA fit around your actual roster?</Heading>
            <RatingRow
              value={answers.q3_roster_fit}
              min={1}
              max={5}
              minLabel="Not at all"
              maxLabel="Perfectly"
              onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, q3_roster_fit: v })))}
            />
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} />
          </>
        )}

        {step === "q4" && (
          <>
            <Heading>What&rsquo;s one thing you love?</Heading>
            <label htmlFor="q4" className="sr-only">
              What&rsquo;s one thing you love?
            </label>
            <textarea
              id="q4"
              rows={4}
              value={answers.q4_love}
              onChange={(e) => setAnswers((p) => ({ ...p, q4_love: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full min-h-[120px] rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q5" && (
          <>
            <Heading>What&rsquo;s been confusing, frustrating or just didn&rsquo;t work?</Heading>
            <label htmlFor="q5" className="sr-only">
              What&rsquo;s been confusing, frustrating or just didn&rsquo;t work?
            </label>
            <textarea
              id="q5"
              rows={4}
              value={answers.q5_frustrating}
              onChange={(e) => setAnswers((p) => ({ ...p, q5_frustrating: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full min-h-[120px] rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q6" && (
          <>
            <Heading>What do you wish VÉLA did that it doesn&rsquo;t yet?</Heading>
            <label htmlFor="q6" className="sr-only">
              What do you wish VÉLA did that it doesn&rsquo;t yet?
            </label>
            <textarea
              id="q6"
              rows={4}
              value={answers.q6_wish}
              onChange={(e) => setAnswers((p) => ({ ...p, q6_wish: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full min-h-[120px] rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q7" && (
          <>
            <Heading>How likely are you to recommend VÉLA to a crew friend?</Heading>
            <RatingRow
              value={answers.q7_recommend}
              min={0}
              max={10}
              minLabel="Not at all likely"
              maxLabel="Extremely likely"
              onChange={(v) => selectAndAdvance(() => setAnswers((p) => ({ ...p, q7_recommend: v })))}
            />
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} />
          </>
        )}

        {step === "q8" && (
          <>
            <Heading>After your trial, what are you likely to do?</Heading>
            <div className="flex flex-col gap-3 mb-2">
              {AFTER_TRIAL_OPTIONS.map((opt) => (
                <ChoiceRow
                  key={opt}
                  label={opt}
                  selected={answers.q8_after_trial === opt}
                  onClick={() =>
                    selectAndAdvance(() => setAnswers((p) => ({ ...p, q8_after_trial: opt })))
                  }
                />
              ))}
            </div>
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} />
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
              value={answers.q8_follow_up}
              onChange={(e) => setAnswers((p) => ({ ...p, q8_follow_up: e.target.value }))}
              placeholder="One sentence is enough…"
              className="w-full min-h-[120px] rounded-xl border border-warmLine bg-cream px-4 py-3 font-sans text-base text-ink placeholder:text-inkFaint/80 outline-none focus:border-gold/60"
            />
            <BottomNav onBack={goBack} showBack showSkip onSkip={advance} onNext={advance} />
          </>
        )}

        {step === "q9" && (
          <>
            <Heading>Can I reach out about your answers?</Heading>
            <div className="flex flex-col gap-3 mb-2">
              {["Yes", "No"].map((opt) => {
                const val = opt === "Yes";
                return (
                  <ChoiceRow
                    key={opt}
                    label={opt}
                    selected={answers.q9_contact_ok === val}
                    onClick={() =>
                      setAnswers((p) => ({
                        ...p,
                        q9_contact_ok: val,
                        q9_chat_ok: val ? p.q9_chat_ok : false,
                      }))
                    }
                  />
                );
              })}
            </div>

            {answers.q9_contact_ok === true && (
              <div className="flex items-start gap-3 mt-4">
                <input
                  id="q9-chat"
                  type="checkbox"
                  checked={answers.q9_chat_ok}
                  onChange={(e) => setAnswers((p) => ({ ...p, q9_chat_ok: e.target.checked }))}
                  className="mt-1 h-5 w-5 shrink-0 accent-gold"
                />
                <label htmlFor="q9-chat" className="text-sm leading-snug text-inkMid">
                  I&rsquo;d be up for a 15-minute chat.
                </label>
              </div>
            )}

            {saveError && (
              <p className="mt-6 text-sm text-coral" role="alert">
                {saveError}
              </p>
            )}

            <BottomNav
              onBack={goBack}
              showBack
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
            <h1 className="font-display text-4xl md:text-5xl font-light text-ink mb-6 leading-tight">
              Thank you.
            </h1>
            <p className="font-sans text-lg text-inkMid leading-relaxed mb-6 max-w-md mx-auto">
              I read every one. You&rsquo;ll hear back about what changes because of what you told me.
            </p>
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-inkFaint mb-10">
              Talk soon. — A crew member who got tired of being tired
            </p>
            <Link
              href="/"
              className="font-sans text-base text-gold underline underline-offset-2 hover:opacity-80"
            >
              Back to velaforcrew.com
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
