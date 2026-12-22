import {
  useEffect,
  useId,
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
} from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";

export type GeneratedPeriod = {
  name: string;
  kind: "LESSON" | "BREAK";
  startTime: string;
  endTime: string;
};
export type GeneratorSettings = {
  startTime: string;
  lessonMinutes: number;
  lessonCount: number;
  breakAfter: string;
  breakMinutes: number;
};

type Step = "configure" | "review";

interface Props {
  weekdaySettings: GeneratorSettings;
  fridaySettings: GeneratorSettings;
  setWeekdaySettings: Dispatch<SetStateAction<GeneratorSettings>>;
  setFridaySettings: Dispatch<SetStateAction<GeneratorSettings>>;
  weekdayPreview?: GeneratedPeriod[];
  fridayPreview?: GeneratedPeriod[];
  error: string;
  saving: boolean;
  onClose: () => void;
  /** Build the previews. Return true when they were generated, false on a validation error. */
  onPreview: () => boolean;
  onSave: () => void;
}

const inputClass =
  "w-full rounded-control border border-border-strong bg-surface px-space-md py-space-sm text-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const primaryBtn =
  "inline-flex items-center gap-space-xs rounded-control bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50";
const ghostBtn =
  "inline-flex items-center gap-space-xs rounded-control px-space-lg py-space-sm text-sm font-medium text-on-surface hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const STEPS: { id: Step; label: string }[] = [
  { id: "configure", label: "Configure" },
  { id: "review", label: "Review" },
];

/* ---------- Step 1: one schedule's settings ---------- */

interface SettingsFieldsetProps {
  label: string;
  settings: GeneratorSettings;
  onChange: Dispatch<SetStateAction<GeneratorSettings>>;
}

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className="flex flex-col gap-space-xs text-xs font-medium text-on-surface-variant">
    {label}
    {children}
  </label>
);

const SettingsFieldset = ({
  label,
  settings,
  onChange,
}: SettingsFieldsetProps) => {
  const patch = (next: Partial<GeneratorSettings>) =>
    onChange((current) => ({ ...current, ...next }));

  return (
    <fieldset className="rounded-card border border-border p-space-lg">
      <legend className="px-space-sm text-sm font-semibold text-on-surface">
        {label}
      </legend>
      <div className="grid gap-space-md sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Starts at">
          <input
            type="time"
            value={settings.startTime}
            onChange={(e) => patch({ startTime: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Lesson length (minutes)">
          <input
            type="number"
            min={1}
            max={240}
            value={settings.lessonMinutes}
            onChange={(e) => patch({ lessonMinutes: Number(e.target.value) })}
            className={inputClass}
          />
        </Field>
        <Field label="Number of lessons">
          <input
            type="number"
            min={1}
            max={24}
            value={settings.lessonCount}
            onChange={(e) => patch({ lessonCount: Number(e.target.value) })}
            className={inputClass}
          />
        </Field>
        <Field label="Break after lesson">
          <input
            type="number"
            min={1}
            max={settings.lessonCount}
            value={settings.breakAfter}
            placeholder="None"
            onChange={(e) => patch({ breakAfter: e.target.value })}
            className={inputClass}
          />
        </Field>
        <Field label="Break length (minutes)">
          <input
            type="number"
            min={1}
            max={240}
            value={settings.breakMinutes}
            onChange={(e) => patch({ breakMinutes: Number(e.target.value) })}
            className={inputClass}
          />
        </Field>
      </div>
    </fieldset>
  );
};

/* ---------- Step 2: one schedule's preview ---------- */

const PreviewList = ({
  title,
  periods,
}: {
  title: string;
  periods?: GeneratedPeriod[];
}) => {
  const lessons = periods?.filter((p) => p.kind === "LESSON").length ?? 0;
  const first = periods?.[0]?.startTime;
  const last = periods?.[periods.length - 1]?.endTime;

  return (
    <section
      aria-label={title}
      className="rounded-card border border-border bg-surface"
    >
      <header className="border-b border-border px-space-lg py-space-md">
        <h3 className="text-sm font-semibold text-on-surface">{title}</h3>
        {periods && periods.length > 0 && (
          <p className="num mt-space-xs text-xs text-on-surface-variant">
            {lessons} {lessons === 1 ? "lesson" : "lessons"} · {first}–{last}
          </p>
        )}
      </header>

      {periods && periods.length > 0 ? (
        <ol className="divide-y divide-border-subtle">
          {periods.map((period, index) => {
            const isBreak = period.kind === "BREAK";
            return (
              <li
                key={`${period.name}-${index}`}
                className={[
                  "flex items-center justify-between gap-space-md px-space-lg py-space-sm text-sm",
                  isBreak ? "bg-surface-container-low" : "",
                ].join(" ")}
              >
                <span className="flex min-w-0 items-center gap-space-sm">
                  <span className="truncate font-medium text-on-surface">
                    {period.name}
                  </span>
                  {isBreak && (
                    <span className="shrink-0 rounded-full bg-surface-container-high px-space-sm py-space-xs text-xs font-medium text-on-surface-variant">
                      Break
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono text-xs text-on-surface-variant">
                  {period.startTime}–{period.endTime}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="px-space-lg py-space-xl text-center text-sm text-on-surface-variant">
          No periods generated.
        </p>
      )}
    </section>
  );
};

/* ---------- Modal ---------- */

export default function PeriodGeneratorModal(props: Props) {
  const {
    weekdaySettings,
    fridaySettings,
    setWeekdaySettings,
    setFridaySettings,
    weekdayPreview,
    fridayPreview,
    error,
    saving,
    onClose,
    onPreview,
    onSave,
  } = props;

  const [step, setStep] = useState<Step>("configure");
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<Element | null>(null);

  const total = (weekdayPreview?.length ?? 0) + (fridayPreview?.length ?? 0);
  const stepIndex = STEPS.findIndex((s) => s.id === step);

  // Remember the opener, lock background scroll, restore focus on close.
  useEffect(() => {
    openerRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
    };
  }, []);

  // Move focus to the heading whenever the step changes.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const handleNext = () => {
    if (onPreview()) setStep("review");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && !saving) {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    // Keep focus inside the dialog.
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-(--overlay-bg) p-space-md sm:p-space-lg"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onKeyDown={handleKeyDown}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col rounded-overlay border border-outline-variant/50 bg-surface shadow-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-space-lg border-b border-border px-space-xl py-space-lg">
          <div className="min-w-0">
            <ol className="mb-space-sm flex items-center gap-space-sm text-xs font-medium">
              {STEPS.map((s, i) => {
                const done = i < stepIndex;
                const current = i === stepIndex;
                return (
                  <li
                    key={s.id}
                    aria-current={current ? "step" : undefined}
                    className="flex items-center gap-space-sm"
                  >
                    <span
                      className={[
                        "num flex h-5 w-5 items-center justify-center rounded-full text-[11px]",
                        current
                          ? "bg-primary text-on-primary"
                          : done
                            ? "bg-success-container text-on-success-container"
                            : "bg-surface-container-high text-on-surface-variant",
                      ].join(" ")}
                    >
                      {done ? <Check size={12} aria-hidden="true" /> : i + 1}
                    </span>
                    <span
                      className={
                        current ? "text-on-surface" : "text-on-surface-variant"
                      }
                    >
                      {s.label}
                    </span>
                    {i < STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="h-px w-6 bg-border-strong"
                      />
                    )}
                  </li>
                );
              })}
            </ol>

            <h2
              id={titleId}
              ref={headingRef}
              tabIndex={-1}
              className="text-lg font-semibold text-on-surface focus:outline-none"
            >
              {step === "configure" ? "Generate periods" : "Review periods"}
            </h2>
            <p
              id={descId}
              className="mt-space-xs text-sm text-on-surface-variant"
            >
              {step === "configure"
                ? "Configure weekday and Friday independently. Existing periods are kept."
                : "Check the schedule below. Nothing is saved until you confirm."}
            </p>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close"
            className="rounded-control p-space-sm text-on-surface-variant hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Body: only this region scrolls */}
        <div className="custom-scrollbar flex-1 overflow-y-auto px-space-xl py-space-lg">
          {step === "configure" ? (
            <div className="flex flex-col gap-space-lg">
              <SettingsFieldset
                label="Weekday schedule"
                settings={weekdaySettings}
                onChange={setWeekdaySettings}
              />
              <SettingsFieldset
                label="Friday schedule"
                settings={fridaySettings}
                onChange={setFridaySettings}
              />
            </div>
          ) : (
            <div className="grid gap-space-lg md:grid-cols-2">
              <PreviewList title="Weekday schedule" periods={weekdayPreview} />
              <PreviewList title="Friday schedule" periods={fridayPreview} />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="mt-space-lg rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
            >
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-space-sm border-t border-border px-space-xl py-space-md">
          {step === "configure" ? (
            <>
              <button type="button" onClick={onClose} className={ghostBtn}>
                Cancel
              </button>
              <button type="button" onClick={handleNext} className={primaryBtn}>
                Preview periods
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => setStep("configure")}
                className={ghostBtn}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Edit settings
              </button>
              <button
                type="button"
                disabled={saving || total === 0}
                onClick={onSave}
                className={primaryBtn}
              >
                {saving ? "Saving…" : `Save ${total} periods`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
