import { Check, Loader, X } from "lucide-react";
import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useForm, useWatch } from "react-hook-form";
import { Field } from "../../utils/formHelper";
import { borderFor } from "../../utils/authUi";
import type { RequestResponse } from "../../interface/common.interface";
import type { ClassStage } from "../../interface/class.interface";
import type {
  ISubject,
  ISubjectCreate,
} from "../../interface/subject.interface";
import type { IAcademicTrack } from "../../interface/academicTrack.interface";

/** What is sent when editing: only the fields that actually changed. */
export type SubjectUpdateData = Partial<ISubjectCreate>;

/**
 * Numbers stay numbers (valueAsNumber). 0 means "use the session default";
 * an emptied field becomes NaN and is also sent as "not set".
 */
interface SubjectFormValues {
  name: string;
  code: string;
  isActive: boolean;
  classStage: ClassStage[];
  preferredTimeOfDay: "ANYTIME" | "MORNING" | "AFTERNOON";
  restrictedTimeOfDay: "NONE" | "MORNING" | "AFTERNOON";
  academicTrackId: string;
  defaultPeriodsPerWeek: number;
  defaultMaxPeriodsPerDay: number;
}

type ServerFieldError = { field: string; message: string };

interface SubjectModalProps {
  onClose: () => void;
  /** Pass a subject to edit it; leave out to add a new one. */
  subject?: ISubject;
  /**
   * Adding sends every field. Editing sends only the fields that changed (and
   * is skipped entirely when nothing changed).
   *
   * Return a failed result, or throw an Error, to show the problem inside the
   * form. Returning nothing, or a successful result, closes the modal.
   */
  onSubmit?: (
    data: ISubjectCreate | SubjectUpdateData,
  ) => void | Promise<RequestResponse<unknown> | undefined>;
  tracks: IAcademicTrack[];
  tracksLoading: boolean;
  tracksError: string | null;
  onRetryTracks: () => void;
}

const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

const INPUT =
  "w-full rounded-control border bg-(--input-bg) px-space-md py-space-sm text-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const CHECKBOX = cx(
  "h-4 w-4 shrink-0 rounded-sm border accent-primary",
  FOCUS_RING,
);

const CLASS_STAGES: { value: ClassStage; label: string }[] = [
  { value: "JSS", label: "Junior Secondary" },
  { value: "SS", label: "Senior Secondary" },
];

type CountKey = "defaultPeriodsPerWeek" | "defaultMaxPeriodsPerDay";

const COUNT_FIELDS: { name: CountKey; label: string }[] = [
  { name: "defaultPeriodsPerWeek", label: "Periods / week" },
  { name: "defaultMaxPeriodsPerDay", label: "Max / day" },
];

// Fields that have an input (and an error line) on screen.
const FIELD_KEYS = [
  "name",
  "code",
  "classStage",
  "academicTrackId",
  "defaultPeriodsPerWeek",
  "defaultMaxPeriodsPerDay",
] as const;
type FieldKey = (typeof FIELD_KEYS)[number];

const isFieldKey = (field: string): field is FieldKey =>
  (FIELD_KEYS as readonly string[]).includes(field);

const isErrorList = (value: unknown): value is ServerFieldError[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      item &&
      typeof item === "object" &&
      typeof item.field === "string" &&
      typeof item.message === "string",
  );

/** null and undefined count as the same thing: "not set". */
const differs = (a: unknown, b: unknown) => (a ?? null) !== (b ?? null);

/** The same stages, whatever order they are listed in. */
const sameStages = (a: ClassStage[], b: ClassStage[]) =>
  a.length === b.length && a.every((stage) => b.includes(stage));

/** Whole numbers only. An emptied field (NaN) means "not set" and is fine. */
const validateCount = (value: number): true | string => {
  if (Number.isNaN(value)) return true;
  if (!Number.isInteger(value) || value < 0) {
    return "Enter a whole number, 0 or more";
  }
  return true;
};

/**
 * Only the fields whose value differs from the saved subject. Comparing the
 * cleaned-up values (trimmed name, 0 turned into "no limit") means retyping
 * the same thing doesn't count as a change.
 */
const getChanges = (
  next: ISubjectCreate,
  original: ISubject,
): SubjectUpdateData => {
  const changes: SubjectUpdateData = {};
  if (differs(next.name, original.name)) changes.name = next.name;
  if (differs(next.code, original.code)) changes.code = next.code;
  if (differs(next.isActive, original.isActive))
    changes.isActive = next.isActive;
  if (!sameStages(next.classStage, original.classStage)) {
    changes.classStage = next.classStage;
  }
  if (next.preferredTimeOfDay !== original.preferredTimeOfDay) changes.preferredTimeOfDay = next.preferredTimeOfDay;
  if (next.restrictedTimeOfDay !== original.restrictedTimeOfDay) changes.restrictedTimeOfDay = next.restrictedTimeOfDay;
  if (differs(next.academicTrackId, original.academicTrackId)) {
    changes.academicTrackId = next.academicTrackId;
  }
  if (differs(next.defaultPeriodsPerWeek, original.defaultPeriodsPerWeek)) {
    changes.defaultPeriodsPerWeek = next.defaultPeriodsPerWeek;
  }
  if (differs(next.defaultMaxPeriodsPerDay, original.defaultMaxPeriodsPerDay)) {
    changes.defaultMaxPeriodsPerDay = next.defaultMaxPeriodsPerDay;
  }
  return changes;
};

const SubjectModal = ({
  onClose,
  subject,
  onSubmit,
  tracks,
  tracksLoading,
  tracksError,
  onRetryTracks,
}: SubjectModalProps) => {
  const isEditing = !!subject;

  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-description`;
  const stageHintId = `${uid}-stage-hint`;
  const stageErrorId = `${uid}-stage-error`;
  const trackHintId = `${uid}-track-hint`;
  const countsHintId = `${uid}-counts-hint`;
  const ids = {
    name: `${uid}-name`,
    code: `${uid}-code`,
    isActive: `${uid}-isActive`,
    academicTrackId: `${uid}-academicTrackId`,
    defaultPeriodsPerWeek: `${uid}-dpw`,
    defaultMaxPeriodsPerDay: `${uid}-dmpd`,
  };

  const dialogRef = useRef<HTMLDivElement>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SubjectFormValues>({
    defaultValues: {
      name: subject?.name ?? "",
      code: subject?.code ?? "",
      isActive: subject?.isActive ?? true,
      classStage: subject?.classStage ?? [],
      preferredTimeOfDay: subject?.preferredTimeOfDay ?? "ANYTIME",
      restrictedTimeOfDay: subject?.restrictedTimeOfDay ?? "NONE",
      academicTrackId: subject?.academicTrackId ?? "",
      defaultPeriodsPerWeek: subject?.defaultPeriodsPerWeek ?? 0,
      defaultMaxPeriodsPerDay: subject?.defaultMaxPeriodsPerDay ?? 0,
    },
  });
  const selectedStages = useWatch({ control, name: "classStage" }) ?? [];
  const isSeniorOnly =
    selectedStages.includes("SS") && !selectedStages.includes("JSS");
  const hasBothStages =
    selectedStages.includes("SS") && selectedStages.includes("JSS");

  // Lock page scroll, focus first field, restore focus on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("input")?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  const close = () => {
    if (!isSubmitting) onClose();
  };

  // Escape closes; Tab stays inside the dialog.
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab") return;

    const focusable = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), select:not([disabled])",
      ) ?? [],
    ).filter(
      (el) => el.offsetParent !== null || el.classList.contains("sr-only"),
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  /**
   * Puts each server error under its own input. Anything for a field the form
   * doesn't show goes in the banner at the top.
   */
  const showServerFailure = (
    message: string,
    serverErrors: ServerFieldError[] | undefined,
  ) => {
    if (!serverErrors || serverErrors.length === 0) {
      setError("root.server", { message });
      return;
    }

    const banner: string[] = [];
    let focused = false;

    serverErrors.forEach(({ field, message: text }) => {
      if (isFieldKey(field)) {
        setError(
          field,
          { type: "server", message: text },
          { shouldFocus: !focused },
        );
        focused = true;
      } else {
        banner.push(text);
      }
    });

    if (banner.length > 0) {
      setError("root.server", { message: banner.join(" ") });
    } else if (!focused) {
      setError("root.server", { message });
    }
  };

  const submit = async (values: SubjectFormValues) => {
    const payload: ISubjectCreate = {
      name: values.name.trim(),
      code: values.code.trim() || null,
      isActive: values.isActive,
      classStage: Array.isArray(values.classStage) ? values.classStage : [],
      preferredTimeOfDay: values.preferredTimeOfDay,
      restrictedTimeOfDay: values.restrictedTimeOfDay,
      academicTrackId:
        values.classStage.includes("SS") && !values.classStage.includes("JSS")
          ? values.academicTrackId || null
          : null,
      defaultPeriodsPerWeek: values.defaultPeriodsPerWeek || null,
      defaultMaxPeriodsPerDay: values.defaultMaxPeriodsPerDay || null,
    };

    // Adding sends everything. Editing sends only what changed.
    let data: ISubjectCreate | SubjectUpdateData = payload;
    if (subject) {
      const changes = getChanges(payload, subject);

      // Nothing changed, so there is nothing to save.
      if (Object.keys(changes).length === 0) {
        onClose();
        return;
      }
      data = changes;
    }

    const fallback = isEditing
      ? "Could not save the subject. Try again."
      : "Could not add the subject. Try again.";

    try {
      const res = await onSubmit?.(data);

      // Only close if the parent didn't signal failure.
      if (res?.success === false) {
        const serverErrors = (res as { errors?: unknown }).errors;
        showServerFailure(
          res.message || fallback,
          isErrorList(serverErrors) ? serverErrors : undefined,
        );
        return;
      }
      onClose();
    } catch (err) {
      setError("root.server", {
        message: err instanceof Error ? err.message : fallback,
      });
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-(--overlay-bg) p-space-md sm:p-space-lg"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onKeyDown={handleKeyDown}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col rounded-overlay border border-outline-variant/50 bg-surface shadow-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-space-md border-b border-border px-space-xl py-space-lg">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-heading text-lg font-semibold text-on-surface"
            >
              {isEditing ? "Edit subject" : "Add subject"}
            </h2>
            <p
              id={descId}
              className="mt-space-xs text-sm text-on-surface-variant"
            >
              Choose where this subject applies and set its default scheduling
              limits.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={isSubmitting}
            aria-label="Close"
            className={cx(
              "grid h-8 w-8 shrink-0 place-items-center rounded-control text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
              FOCUS_RING,
            )}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Form: only the body scrolls, so the actions stay in view */}
        <form
          onSubmit={handleSubmit(submit)}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="scrollable-container flex-1 space-y-space-xl px-space-xl py-space-lg">
            {errors.root?.server && (
              <p
                role="alert"
                className="rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
              >
                {errors.root.server.message}
              </p>
            )}

            {/* Identity */}
            <div className="grid gap-space-lg sm:grid-cols-[1fr_9rem]">
              <Field
                label="Subject name (required)"
                htmlFor={ids.name}
                error={errors.name?.message}
              >
                <input
                  id={ids.name}
                  type="text"
                  autoComplete="off"
                  placeholder="Mathematics"
                  aria-required="true"
                  aria-invalid={!!errors.name}
                  aria-describedby={
                    errors.name ? `${ids.name}-error` : undefined
                  }
                  className={cx(INPUT, borderFor(!!errors.name))}
                  {...register("name", {
                    validate: (value) =>
                      value.trim().length > 0 || "Enter a subject name",
                  })}
                />
              </Field>

              <Field
                label="Code (optional)"
                htmlFor={ids.code}
                error={errors.code?.message}
              >
                <input
                  id={ids.code}
                  type="text"
                  autoComplete="off"
                  placeholder="MTH101"
                  aria-invalid={!!errors.code}
                  aria-describedby={
                    errors.code ? `${ids.code}-error` : undefined
                  }
                  className={cx(INPUT, "font-mono", borderFor(!!errors.code))}
                  {...register("code", {
                    validate: (value) =>
                      !value ||
                      value.trim().length <= 20 ||
                      "Code must be 20 characters or fewer",
                  })}
                />
              </Field>
            </div>

            {/* Class stage: selectable tiles, state shown by icon and border */}
            <fieldset
              aria-describedby={cx(
                stageHintId,
                errors.classStage && stageErrorId,
              )}
              className="space-y-space-sm"
            >
              <legend className="text-sm font-medium text-on-surface">
                Class stage (required)
              </legend>
              <p id={stageHintId} className="text-xs text-on-surface-variant">
                Select which stages this subject applies to.
              </p>
              <div className="grid grid-cols-2 gap-space-sm pt-space-xs">
                {CLASS_STAGES.map(({ value, label }) => {
                  const inputId = `${uid}-classStage-${value}`;
                  return (
                    <label
                      key={value}
                      htmlFor={inputId}
                      className={cx(
                        "group flex cursor-pointer items-center gap-space-md rounded-control border bg-(--input-bg) p-space-md transition-colors motion-reduce:transition-none",
                        "hover:border-primary/60 has-checked:border-primary has-checked:bg-primary-soft",
                        "has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-surface",
                        errors.classStage
                          ? "border-error"
                          : "border-border-strong",
                      )}
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        value={value}
                        aria-invalid={!!errors.classStage}
                        className="sr-only"
                        {...register("classStage", {
                          validate: (v) =>
                            (v && v.length > 0) ||
                            "Select at least one class stage",
                        })}
                      />
                      <span
                        aria-hidden="true"
                        className="grid h-5 w-5 shrink-0 place-items-center rounded-sm border border-border-strong bg-surface text-on-primary group-has-checked:border-primary group-has-checked:bg-primary"
                      >
                        <Check
                          size={12}
                          strokeWidth={3}
                          className="hidden group-has-checked:block"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-on-surface">
                          {value}
                        </span>
                        <span className="block text-xs text-on-surface-variant">
                          {label}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.classStage?.message && (
                <p
                  id={stageErrorId}
                  role="alert"
                  className="text-xs text-error"
                >
                  {errors.classStage.message}
                </p>
              )}
              {hasBothStages && (
                <p className="text-xs text-on-surface-variant">
                  Subjects that include JSS cannot be assigned to an academic
                  track.
                </p>
              )}
            </fieldset>

            {isSeniorOnly && (
              <Field
                label="Academic track (optional)"
                htmlFor={ids.academicTrackId}
                error={errors.academicTrackId?.message}
              >
                <select
                  id={ids.academicTrackId}
                  aria-invalid={!!errors.academicTrackId}
                  aria-busy={tracksLoading}
                  aria-describedby={trackHintId}
                  disabled={tracksLoading}
                  className={cx(INPUT, borderFor(!!errors.academicTrackId))}
                  {...register("academicTrackId")}
                >
                  <option value="">
                    {tracksLoading
                      ? "Loading tracks…"
                      : "General subject (no track)"}
                  </option>
                  {subject?.academicTrack &&
                    !tracks.some(
                      (track) => track.id === subject.academicTrackId,
                    ) && (
                      <option value={subject.academicTrackId ?? ""} disabled>
                        {subject.academicTrack.name} (inactive)
                      </option>
                    )}
                  {tracks.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.name}
                    </option>
                  ))}
                </select>
                <p
                  id={trackHintId}
                  className="mt-space-xs text-xs text-on-surface-variant"
                >
                  Leave empty for a general SS subject.
                </p>
                {tracksError && (
                  <div
                    role="alert"
                    className="mt-space-sm flex items-center justify-between gap-space-sm rounded-control bg-error-container px-space-md py-space-sm text-xs text-on-error-container"
                  >
                    <span>{tracksError}</span>
                    <button
                      type="button"
                      onClick={onRetryTracks}
                      className={cx(
                        "shrink-0 rounded-control px-space-xs font-medium underline underline-offset-2",
                        FOCUS_RING,
                      )}
                    >
                      Retry
                    </button>
                  </div>
                )}
              </Field>
            )}

            {/* Scheduling defaults */}
            <Field label="Preferred Time of Day" htmlFor={`${uid}-preferred-time`}>
              <select id={`${uid}-preferred-time`} className={INPUT} {...register("preferredTimeOfDay")}>
                <option value="ANYTIME">Anytime — No preferred time of day</option>
                <option value="MORNING">Morning — Prioritize morning periods</option>
                <option value="AFTERNOON">Afternoon — Prioritize afternoon periods</option>
              </select>
            </Field>
            <Field label="Scheduling restriction" htmlFor={`${uid}-restricted-time`}>
              <select id={`${uid}-restricted-time`} className={INPUT} {...register("restrictedTimeOfDay")}>
                <option value="NONE">No restriction</option>
                <option value="MORNING">Morning only</option>
                <option value="AFTERNOON">Afternoon only</option>
              </select>
              <p className="mt-space-xs text-xs text-on-surface-variant">Limits when this subject may be scheduled during the school day.</p>
            </Field>
            <fieldset
              aria-describedby={countsHintId}
              className="space-y-space-sm"
            >
              <legend className="text-sm font-medium text-on-surface">
                Scheduling defaults
              </legend>
              <p id={countsHintId} className="text-xs text-on-surface-variant">
                Leave as 0 to use the session defaults.
              </p>
              <div className="grid gap-space-lg pt-space-xs sm:grid-cols-3">
                {COUNT_FIELDS.map(({ name, label }) => (
                  <Field
                    key={name}
                    label={label}
                    htmlFor={ids[name]}
                    error={errors[name]?.message}
                  >
                    <input
                      id={ids[name]}
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      aria-invalid={!!errors[name]}
                      aria-describedby={
                        errors[name] ? `${ids[name]}-error` : undefined
                      }
                      className={cx(INPUT, "num", borderFor(!!errors[name]))}
                      {...register(name, {
                        valueAsNumber: true,
                        validate: (value) => validateCount(value),
                      })}
                    />
                  </Field>
                ))}
              </div>
            </fieldset>

            {/* Options */}
            <fieldset className="space-y-space-md">
              <legend className="mb-space-sm text-sm font-medium text-on-surface">
                Options
              </legend>
              <label
                htmlFor={ids.isActive}
                className="flex items-center gap-space-sm text-sm text-on-surface"
              >
                <input
                  type="checkbox"
                  id={ids.isActive}
                  className={CHECKBOX}
                  {...register("isActive")}
                />
                Active
              </label>
            </fieldset>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-space-sm border-t border-border px-space-xl py-space-md">
            <button
              type="button"
              onClick={close}
              disabled={isSubmitting}
              className={cx(
                "rounded-control px-space-lg py-space-sm text-sm font-medium text-on-surface transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
                FOCUS_RING,
              )}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={cx(
                "inline-flex items-center gap-space-sm rounded-control bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
                FOCUS_RING,
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader
                    size={16}
                    strokeWidth={2}
                    className="motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  <span>Saving…</span>
                </>
              ) : isEditing ? (
                "Save changes"
              ) : (
                "Add subject"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default SubjectModal;
