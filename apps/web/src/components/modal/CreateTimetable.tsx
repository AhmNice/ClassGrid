import { createPortal } from "react-dom";
import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { Loader, X } from "lucide-react";
import { borderFor, cx, FOCUS_RING, INPUT } from "../../utils/authUi";
import { Field } from "../../utils/formHelper";
import type {
  ITimetableCreate,
  ITimetableListItem,
} from "../../interface/timetable.interface";

interface CreateTimetableModalProps {
  termId: string;
  basedOn?: ITimetableListItem;
  onSubmit: (
    data: ITimetableCreate,
  ) => Promise<{ success: boolean; message?: string }>;
  onClose: () => void;
}

interface FormValues {
  name: string;
  version: number;
}

const CreateTimetableModal = ({
  termId,
  basedOn,
  onSubmit,
  onClose,
}: CreateTimetableModalProps) => {
  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-description`;
  const termWarningId = `${uid}-term-warning`;
  const ids = {
    name: `${uid}-name`,
    version: `${uid}-version`,
  };

  const isDuplicate = Boolean(basedOn);
  const hasTerm = Boolean(termId);

  const {
    register,
    handleSubmit,
    setError,
    formState: { isSubmitting, errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: basedOn ? `${basedOn.name} (copy)` : "",
      version: basedOn ? basedOn.version + 1 : 1,
    },
  });

  const dialogRef = useRef<HTMLDivElement>(null);

  // Lock scroll, focus first field, restore focus on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("input, select")?.focus();

    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  const close = () => {
    if (!isSubmitting) onClose();
  };

  // Escape closes; Tab stays inside the dialog.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab") return;

    const focusable = Array.from(
      dialogRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled])",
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

  const submit = async (values: FormValues) => {
    const data: ITimetableCreate = {
      termId,
      name: values.name.trim(),
      version: values.version,
      ...(isDuplicate && basedOn ? { basedOnId: basedOn.id } : {}),
    };

    try {
      const res = await onSubmit(data);
      if (!res.success) {
        setError("root.server", {
          message: res.message ?? "Could not create the timetable.",
        });
      }
      // Caller closes on success: this modal doesn't know if the parent
      // wants to navigate, stay open, etc.
    } catch (err) {
      setError("root.server", {
        message:
          err instanceof Error
            ? err.message
            : "Could not create the timetable. Try again.",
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
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col rounded-overlay border border-border bg-surface shadow-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-space-md border-b border-border px-space-xl py-space-lg">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-heading text-lg font-semibold text-on-surface"
            >
              {isDuplicate ? "Duplicate timetable" : "Create timetable"}
            </h2>
            <p
              id={descId}
              className="mt-space-xs text-sm text-on-surface-variant"
            >
              {isDuplicate && basedOn ? (
                <>
                  Based on{" "}
                  <span className="font-medium text-on-surface">
                    {basedOn.name}
                  </span>{" "}
                  <span className="num font-mono text-xs">
                    v{basedOn.version}
                  </span>
                </>
              ) : (
                "Name the timetable and set its version number."
              )}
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
          <div className="scrollable-container flex-1 space-y-space-lg px-space-xl py-space-lg">
            {errors.root?.server && (
              <p
                role="alert"
                className="rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
              >
                {errors.root.server.message}
              </p>
            )}
            {!hasTerm && (
              <p
                id={termWarningId}
                role="alert"
                className="rounded-control border border-warning/40 bg-warning-container px-space-md py-space-sm text-sm text-on-warning-container"
              >
                Choose an academic session and a term before creating a
                timetable.
              </p>
            )}

            <Field
              label="Timetable name (required)"
              htmlFor={ids.name}
              error={errors.name?.message}
            >
              <input
                id={ids.name}
                type="text"
                autoComplete="off"
                placeholder="Weekday Schedule"
                aria-required="true"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                className={cx(INPUT, borderFor(!!errors.name))}
                {...register("name", {
                  validate: (v) =>
                    v.trim().length > 0 || "Enter a timetable name",
                })}
              />
            </Field>

            <Field
              label="Version (required)"
              htmlFor={ids.version}
              error={errors.version?.message}
              hint="A whole number, 1 or more."
            >
              <input
                id={ids.version}
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                aria-required="true"
                aria-invalid={!!errors.version}
                aria-describedby={
                  errors.version
                    ? `${ids.version}-error`
                    : `${ids.version}-hint`
                }
                className={cx(INPUT, "num", borderFor(!!errors.version))}
                {...register("version", {
                  valueAsNumber: true,
                  validate: (v) =>
                    (Number.isInteger(v) && v >= 1) ||
                    "Enter a whole number of 1 or more",
                })}
              />
            </Field>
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
              disabled={isSubmitting || !hasTerm}
              aria-describedby={!hasTerm ? termWarningId : undefined}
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
                  <span>{isDuplicate ? "Duplicating…" : "Creating…"}</span>
                </>
              ) : isDuplicate ? (
                "Create copy"
              ) : (
                "Create timetable"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default CreateTimetableModal;
