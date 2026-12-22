import { Loader, X } from "lucide-react";
import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { Field } from "../../utils/formHelper";
import type {
  ITeacher,
  ITeacherCreate,
} from "../../interface/teacher.interface";

/* ---------------------------------- types --------------------------------- */

/**
 * The form keeps the three limits as text so an empty box can mean "no
 * limit". They become numbers (or null) only when the form is submitted.
 */
interface TeacherFormValues {
  title: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  staffCode: string;
  maxPeriodsPerDay: string;
  maxPeriodsPerWeek: string;
  maxConsecutivePeriods: string;
  isActive: boolean;
}

/** What is sent when editing: only the fields that actually changed. */
export type TeacherUpdateData = Partial<ITeacherCreate>;

type ServerFieldError = { field: string; message: string };

interface SubmitResult {
  success: boolean;
  message?: string;
  /** On failure this can be a list of { field, message } errors. */
  data?: unknown;
}

interface AddTeacherModalProps {
  close: () => void;
  teacher?: ITeacher;
  onSubmit?: (
    data: ITeacherCreate | TeacherUpdateData,
  ) => void | SubmitResult | Promise<void | SubmitResult>;
}

type LimitKey =
  "maxPeriodsPerDay" | "maxPeriodsPerWeek" | "maxConsecutivePeriods";

/* --------------------------------- helpers -------------------------------- */

const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

const INPUT =
  "w-full rounded-control border bg-(--input-bg) px-space-md py-space-sm text-sm text-on-surface placeholder:text-on-surface-variant/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const borderFor = (hasError: boolean) =>
  hasError ? "border-error" : "border-(--input-border)";

const TITLES = ["Mr", "Mrs", "Miss", "Ms", "Dr", "Prof", "Engr"];

// Sensible ceilings, so a typo like 200 is caught.
const MAX_PER_DAY = 15;
const MAX_PER_WEEK = 75;

// Fields that have an input (and an error line) on screen.
const FIELD_KEYS = [
  "title",
  "firstName",
  "lastName",
  "email",
  "phone",
  "staffCode",
  "maxPeriodsPerDay",
  "maxPeriodsPerWeek",
  "maxConsecutivePeriods",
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

/** "" -> null (no limit), "6" -> 6. */
const toLimit = (value: string): number | null =>
  value.trim() === "" ? null : Number(value);

/** null -> "" (empty box), 6 -> "6". */
const limitText = (value: number | null | undefined) =>
  value == null ? "" : String(value);

/**
 * Only the fields whose value differs from the saved teacher. Comparing the
 * cleaned-up values (trimmed text, limits as numbers) means "  Ade " or "6"
 * typed over 6 doesn't count as a change.
 */
const getChanges = (
  next: ITeacherCreate,
  original: ITeacher,
): TeacherUpdateData => {
  const changes: TeacherUpdateData = {};
  if (next.title !== original.title) changes.title = next.title;
  if (next.firstName !== original.firstName) changes.firstName = next.firstName;
  if (next.lastName !== original.lastName) changes.lastName = next.lastName;
  if (next.email !== original.email) changes.email = next.email;
  if (next.phone !== original.phone) changes.phone = next.phone;
  if (next.staffCode !== original.staffCode) changes.staffCode = next.staffCode;
  if (next.maxPeriodsPerDay !== original.maxPeriodsPerDay) {
    changes.maxPeriodsPerDay = next.maxPeriodsPerDay;
  }
  if (next.maxPeriodsPerWeek !== original.maxPeriodsPerWeek) {
    changes.maxPeriodsPerWeek = next.maxPeriodsPerWeek;
  }
  if (next.maxConsecutivePeriods !== original.maxConsecutivePeriods) {
    changes.maxConsecutivePeriods = next.maxConsecutivePeriods;
  }
  if (next.isActive !== original.isActive) changes.isActive = next.isActive;
  return changes;
};

/** Empty is fine. Otherwise it must be a whole number from 1 up to `max`. */
const checkLimit = (value: string, max: number): string | true => {
  if (value.trim() === "") return true;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    return "Enter a whole number of 1 or more";
  }
  if (number > max) return `Enter ${max} or less`;
  return true;
};

/* ---------------------------------- modal --------------------------------- */

const AddTeacherModal = ({
  close: onClose,
  teacher,
  onSubmit,
}: AddTeacherModalProps) => {
  const isEditing = !!teacher;

  const uid = useId();
  const titleId = `${uid}-modal-title`;
  const descId = `${uid}-modal-description`;
  const limitsHintId = `${uid}-limits-hint`;
  const activeHintId = `${uid}-active-hint`;
  const ids = {
    title: `${uid}-title`,
    firstName: `${uid}-first-name`,
    lastName: `${uid}-last-name`,
    email: `${uid}-email`,
    phone: `${uid}-phone`,
    staffCode: `${uid}-staff-code`,
    maxPeriodsPerDay: `${uid}-per-day`,
    maxPeriodsPerWeek: `${uid}-per-week`,
    maxConsecutivePeriods: `${uid}-consecutive`,
    isActive: `${uid}-is-active`,
  };

  const dialogRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    getValues,
    trigger,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TeacherFormValues>({
    defaultValues: {
      title: teacher?.title ?? "",
      firstName: teacher?.firstName ?? "",
      lastName: teacher?.lastName ?? "",
      email: teacher?.email ?? "",
      phone: teacher?.phone ?? "",
      staffCode: teacher?.staffCode ?? "",
      maxPeriodsPerDay: limitText(teacher?.maxPeriodsPerDay),
      maxPeriodsPerWeek: limitText(teacher?.maxPeriodsPerWeek),
      maxConsecutivePeriods: limitText(teacher?.maxConsecutivePeriods),
      // New teachers can be timetabled straight away.
      isActive: teacher?.isActive ?? true,
    },
  });

  // Lock page scroll, focus the first field, and restore focus on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("select, input")?.focus();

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
    ).filter((el) => el.offsetParent !== null);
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
  const showServerFailure = (result: SubmitResult, fallback: string) => {
    const message = result.message || fallback;

    if (!isErrorList(result.data)) {
      setError("root.server", { message });
      return;
    }

    const banner: string[] = [];
    let focused = false;

    result.data.forEach(({ field, message: text }) => {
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

  const submit = async (values: TeacherFormValues) => {
    const payload: ITeacherCreate = {
      title: values.title,
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      staffCode: values.staffCode.trim(),
      maxPeriodsPerDay: toLimit(values.maxPeriodsPerDay),
      maxPeriodsPerWeek: toLimit(values.maxPeriodsPerWeek),
      maxConsecutivePeriods: toLimit(values.maxConsecutivePeriods),
      isActive: values.isActive,
    };

    // Adding sends everything. Editing sends only what changed.
    let data: ITeacherCreate | TeacherUpdateData = payload;
    if (teacher) {
      const changes = getChanges(payload, teacher);

      // Nothing changed, so there is nothing to save.
      if (Object.keys(changes).length === 0) {
        onClose();
        return;
      }
      data = changes;
    }

    const fallback = isEditing
      ? "Could not save the teacher. Try again."
      : "Could not add the teacher. Try again.";

    try {
      const result = await onSubmit?.(data);

      // Only an explicit failure keeps the modal open.
      if (result && result.success === false) {
        showServerFailure(result, fallback);
        return;
      }
      onClose();
    } catch (err) {
      setError("root.server", {
        message: err instanceof Error ? err.message : fallback,
      });
    }
  };

  /** Shared aria wiring: marks the input invalid and points at its error line. */
  const describe = (id: string, hasError: boolean, extra?: string) => ({
    "aria-invalid": hasError,
    "aria-describedby": cx(hasError && `${id}-error`, extra) || undefined,
  });

  /** The three workload limits share one layout; only the rules differ. */
  const limitFields: {
    name: LimitKey;
    label: string;
    placeholder: string;
    rules: Parameters<typeof register<LimitKey>>[1];
  }[] = [
    {
      name: "maxPeriodsPerDay",
      label: "Per day",
      placeholder: "6",
      rules: {
        validate: (value) => {
          const limit = checkLimit(value, MAX_PER_DAY);
          if (limit !== true) return limit;

          const day = toLimit(value);
          const week = toLimit(getValues("maxPeriodsPerWeek"));
          if (day !== null && week !== null && day > week) {
            return "Can’t be more than the weekly limit";
          }
          return true;
        },
        // These three depend on each other, so re-check them.
        onChange: () => trigger(["maxPeriodsPerWeek", "maxConsecutivePeriods"]),
      },
    },
    {
      name: "maxPeriodsPerWeek",
      label: "Per week",
      placeholder: "30",
      rules: {
        validate: (value) => checkLimit(value, MAX_PER_WEEK),
        onChange: () => trigger("maxPeriodsPerDay"),
      },
    },
    {
      name: "maxConsecutivePeriods",
      label: "In a row",
      placeholder: "3",
      rules: {
        validate: (value) => {
          const limit = checkLimit(value, MAX_PER_DAY);
          if (limit !== true) return limit;

          const row = toLimit(value);
          const day = toLimit(getValues("maxPeriodsPerDay"));
          if (row !== null && day !== null && row > day) {
            return "Can’t be more than the daily limit";
          }
          return true;
        },
      },
    },
  ];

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
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col rounded-overlay border border-border bg-surface shadow-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-space-md border-b border-border px-space-xl py-space-lg">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-heading text-lg font-semibold text-on-surface"
            >
              {isEditing ? "Edit teacher" : "Add teacher"}
            </h2>
            <p
              id={descId}
              className="mt-space-xs text-sm text-on-surface-variant"
            >
              Contact details and the workload limits the timetable must
              respect.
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
            <div className="space-y-space-lg">
              <div className="grid gap-space-lg sm:grid-cols-[7rem_1fr_1fr]">
                <Field
                  label="Title (required)"
                  htmlFor={ids.title}
                  error={errors.title?.message}
                >
                  <select
                    id={ids.title}
                    aria-required="true"
                    className={cx(INPUT, borderFor(!!errors.title))}
                    {...describe(ids.title, !!errors.title)}
                    {...register("title", { required: "Select a title" })}
                  >
                    <option value="" disabled>
                      Select
                    </option>
                    {TITLES.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="First name (required)"
                  htmlFor={ids.firstName}
                  error={errors.firstName?.message}
                >
                  <input
                    id={ids.firstName}
                    type="text"
                    autoComplete="given-name"
                    aria-required="true"
                    className={cx(INPUT, borderFor(!!errors.firstName))}
                    {...describe(ids.firstName, !!errors.firstName)}
                    {...register("firstName", {
                      validate: (value) =>
                        value.trim().length > 0 || "Enter a first name",
                    })}
                  />
                </Field>

                <Field
                  label="Last name (required)"
                  htmlFor={ids.lastName}
                  error={errors.lastName?.message}
                >
                  <input
                    id={ids.lastName}
                    type="text"
                    autoComplete="family-name"
                    aria-required="true"
                    className={cx(INPUT, borderFor(!!errors.lastName))}
                    {...describe(ids.lastName, !!errors.lastName)}
                    {...register("lastName", {
                      validate: (value) =>
                        value.trim().length > 0 || "Enter a last name",
                    })}
                  />
                </Field>
              </div>

              <Field
                label="Staff code (required)"
                htmlFor={ids.staffCode}
                error={errors.staffCode?.message}
                hint="The school's own ID for this teacher, for example TCH-001."
              >
                <input
                  id={ids.staffCode}
                  type="text"
                  autoComplete="off"
                  placeholder="TCH-001"
                  aria-required="true"
                  className={cx(
                    INPUT,
                    "font-mono",
                    borderFor(!!errors.staffCode),
                  )}
                  aria-invalid={!!errors.staffCode}
                  aria-describedby={
                    errors.staffCode
                      ? `${ids.staffCode}-error`
                      : `${ids.staffCode}-hint`
                  }
                  {...register("staffCode", {
                    validate: (value) =>
                      value.trim().length > 0 || "Enter a staff code",
                  })}
                />
              </Field>
            </div>

            {/* Contact */}
            <div className="grid gap-space-lg sm:grid-cols-2">
              <Field
                label="Email (required)"
                htmlFor={ids.email}
                error={errors.email?.message}
              >
                <input
                  id={ids.email}
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="teacher@school.com"
                  aria-required="true"
                  className={cx(INPUT, borderFor(!!errors.email))}
                  {...describe(ids.email, !!errors.email)}
                  {...register("email", {
                    required: "Enter an email address",
                    validate: (value) =>
                      /^\S+@\S+\.\S+$/.test(value.trim()) ||
                      "Enter a valid email address",
                  })}
                />
              </Field>

              <Field
                label="Phone (required)"
                htmlFor={ids.phone}
                error={errors.phone?.message}
              >
                <input
                  id={ids.phone}
                  type="tel"
                  autoComplete="off"
                  placeholder="0803 000 0000"
                  aria-required="true"
                  className={cx(INPUT, "num", borderFor(!!errors.phone))}
                  {...describe(ids.phone, !!errors.phone)}
                  {...register("phone", {
                    required: "Enter a phone number",
                    validate: (value) =>
                      /^\+?[0-9\s()-]{7,20}$/.test(value.trim()) ||
                      "Enter a valid phone number",
                  })}
                />
              </Field>
            </div>

            {/* Workload limits used when building timetables */}
            <fieldset
              aria-describedby={limitsHintId}
              className="space-y-space-sm"
            >
              <legend className="text-sm font-medium text-on-surface">
                Workload limits (optional)
              </legend>
              <p id={limitsHintId} className="text-xs text-on-surface-variant">
                The timetable won’t go over these. Leave a box empty for no
                limit.
              </p>

              <div className="grid gap-space-lg pt-space-xs sm:grid-cols-3">
                {limitFields.map(({ name, label, placeholder, rules }) => (
                  <Field
                    key={name}
                    label={label}
                    htmlFor={ids[name]}
                    error={errors[name]?.message}
                  >
                    <input
                      id={ids[name]}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      placeholder={placeholder}
                      className={cx(INPUT, "num", borderFor(!!errors[name]))}
                      {...describe(ids[name], !!errors[name])}
                      {...register(name, rules)}
                    />
                  </Field>
                ))}
              </div>
            </fieldset>

            {/* Availability */}
            <label
              htmlFor={ids.isActive}
              className="flex cursor-pointer items-start gap-space-sm text-sm text-on-surface"
            >
              <input
                id={ids.isActive}
                type="checkbox"
                aria-describedby={activeHintId}
                className={cx(
                  "mt-0.5 h-4 w-4 shrink-0 rounded-sm border accent-primary",
                  FOCUS_RING,
                )}
                {...register("isActive")}
              />
              <span>
                Available for timetabling
                <span
                  id={activeHintId}
                  className="mt-space-xs block text-xs text-on-surface-variant"
                >
                  Untick to keep this teacher on file without scheduling them.
                </span>
              </span>
            </label>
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
                "Add teacher"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default AddTeacherModal;
