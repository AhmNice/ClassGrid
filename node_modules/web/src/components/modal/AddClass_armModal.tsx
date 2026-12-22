import { useForm } from "react-hook-form";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Loader, X } from "lucide-react";
import type {
  ClassStage,
  IClassLevel,
  IClassLevelCreate,
} from "../../interface/class.interface";
import type {
  IClassArm,
  IClassArmCreate,
  IClassArmUpdate,
} from "../../interface/classArm.interface";
import type { IAcademicTrack } from "../../interface/academicTrack.interface";
import { borderFor, cx, FOCUS_RING, INPUT } from "../../utils/authUi";
import { Field } from "../../utils/formHelper";

/** The few fields the arm form needs from a class level. */
interface ClassLevelOption {
  id: string;
  name: string;
  stage: ClassStage;
}

/** What is sent when editing a class level: only the fields that changed. */
export type ClassLevelUpdate = Partial<IClassLevelCreate>;

type ModalProps =
  | {
      type: "CLASS";
      /** Pass a class level to edit it; leave out to create one. */
      classLevel?: IClassLevel;
      onClose: () => void;
      onSubmit?: (
        values: IClassLevelCreate | ClassLevelUpdate,
      ) => void | Promise<void>;
    }
  | {
      type: "ARM";
      /** The class levels an arm can belong to. */
      classLevels: ClassLevelOption[];
      tracks: IAcademicTrack[];
      tracksLoading: boolean;
      tracksError: string | null;
      onRetryTracks: () => void;
      editingArm?: IClassArm;
      onClose: () => void;
      onSubmit?: (
        values: IClassArmCreate | IClassArmUpdate,
      ) => void | Promise<void>;
    };

/**
 * One form shape for both modes. Only the fields that are on screen are
 * registered, so the others are never validated or sent. (A union of two
 * shapes made `errors.rank` and `errors.classLevelId` a type error.)
 */
interface FormValues {
  name: string;
  isActive: boolean;
  classLevelId: string;
  academicTrackId: string;
  rank: number;
  stage: ClassStage;
}

const CLASS_STAGES: { value: ClassStage; label: string }[] = [
  { value: "JSS", label: "JSS (Junior Secondary)" },
  { value: "SS", label: "SS (Senior Secondary)" },
];

/** Only the fields whose value differs from the saved class level. */
const getClassLevelChanges = (
  next: IClassLevelCreate,
  original: IClassLevel,
): ClassLevelUpdate => {
  const changes: ClassLevelUpdate = {};
  if (next.name !== original.name) changes.name = next.name;
  if (next.rank !== original.rank) changes.rank = next.rank;
  if (next.stage !== original.stage) changes.stage = next.stage;
  if (next.isActive !== original.isActive) changes.isActive = next.isActive;
  return changes;
};

const AddClass_armModal = (props: ModalProps) => {
  const { type, onClose } = props;
  const dialogRef = useRef<HTMLDivElement>(null);

  const isArm = type === "ARM";
  const editing = props.type === "CLASS" ? props.classLevel : undefined;
  const editingArm = props.type === "ARM" ? props.editingArm : undefined;
  const isEditing = Boolean(editing || editingArm);

  const uid = useId();
  const titleId = `${uid}-title`;
  const descId = `${uid}-description`;
  const activeHintId = `${uid}-active-hint`;
  const ids = {
    classLevelId: `${uid}-class-level`,
    armName: `${uid}-arm-name`,
    academicTrackId: `${uid}-track`,
    className: `${uid}-class-name`,
    stage: `${uid}-stage`,
    rank: `${uid}-rank`,
    isActive: `${uid}-active`,
  };

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    shouldUnregister: true,
    defaultValues: {
      name: editing?.name ?? editingArm?.name ?? "",
      isActive: editing?.isActive ?? editingArm?.isActive ?? true,
      classLevelId: editingArm?.classLevelId ?? "",
      academicTrackId: editingArm?.academicTrackId ?? "",
      rank: editing?.rank ?? 1,
      stage: editing?.stage ?? "JSS",
    },
  });

  const selectedClassLevelId = watch("classLevelId");
  const selectedLevel =
    props.type === "ARM"
      ? props.classLevels.find((level) => level.id === selectedClassLevelId)
      : undefined;
  const isSeniorClass =
    (editingArm?.classStage ?? selectedLevel?.stage) === "SS";

  // Lock page scroll, focus the first editable control, restore focus on close.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current
      ?.querySelector<HTMLElement>(
        "select:not([disabled]), input:not([readonly])",
      )
      ?.focus();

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

  const submit = handleSubmit(async (values) => {
    const name = values.name.trim();

    try {
      // Checking `props.type` (not `isArm`) lets TypeScript pick the right
      // onSubmit, so no casts are needed.
      if (props.type === "ARM") {
        const academicTrackId = values.academicTrackId || null;
        if (editingArm) {
          const changes: IClassArmUpdate = {};
          if (name !== editingArm.name) changes.name = name;
          if (values.isActive !== editingArm.isActive) {
            changes.isActive = values.isActive;
          }
          if (academicTrackId !== (editingArm.academicTrackId ?? null)) {
            changes.academicTrackId = academicTrackId;
          }
          if (Object.keys(changes).length > 0) {
            await props.onSubmit?.(changes);
          }
        } else {
          const payload: IClassArmCreate = {
            classLevelId: values.classLevelId,
            name,
            isActive: values.isActive,
          };
          if (isSeniorClass) payload.academicTrackId = academicTrackId;
          await props.onSubmit?.(payload);
        }
      } else {
        const payload: IClassLevelCreate = {
          name,
          rank: values.rank,
          isActive: values.isActive,
          stage: values.stage,
        };

        if (editing) {
          const changes = getClassLevelChanges(payload, editing);
          // Nothing changed, so there is nothing to save.
          if (Object.keys(changes).length > 0) {
            await props.onSubmit?.(changes);
          }
        } else {
          await props.onSubmit?.(payload);
        }
      }
      onClose();
    } catch (err) {
      setError("root.server", {
        message:
          err instanceof Error
            ? err.message
            : "Something went wrong. Try again.",
      });
    }
  });

  const title = isArm
    ? editingArm
      ? "Edit class arm"
      : "Add class arm"
    : editing
      ? "Edit class level"
      : "Add class level";

  const description = isArm
    ? "An arm is a division of a class level, such as JSS 1 A."
    : "A class level is a year group, such as JSS 1 or SS 2.";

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
              {title}
            </h2>
            <p
              id={descId}
              className="mt-space-xs text-sm text-on-surface-variant"
            >
              {description}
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
          onSubmit={submit}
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

            {props.type === "ARM" ? (
              <>
                <Field
                  label={editingArm ? "Class level" : "Class level (required)"}
                  htmlFor={ids.classLevelId}
                  error={errors.classLevelId?.message}
                  hint={
                    editingArm
                      ? "An arm can't be moved to another class level."
                      : "The parent class level this arm belongs to."
                  }
                >
                  {editingArm ? (
                    <input
                      id={ids.classLevelId}
                      value={
                        props.classLevels.find(
                          (level) => level.id === editingArm.classLevelId,
                        )?.name ?? editingArm.className
                      }
                      readOnly
                      aria-describedby={`${ids.classLevelId}-hint`}
                      className={cx(
                        INPUT,
                        "cursor-default bg-surface-container-low text-on-surface-variant",
                      )}
                    />
                  ) : (
                    <select
                      id={ids.classLevelId}
                      aria-required="true"
                      aria-invalid={!!errors.classLevelId}
                      aria-describedby={
                        errors.classLevelId
                          ? `${ids.classLevelId}-error`
                          : `${ids.classLevelId}-hint`
                      }
                      className={cx(INPUT, borderFor(!!errors.classLevelId))}
                      {...register("classLevelId", {
                        required: "Select a class level",
                      })}
                    >
                      <option value="">Select a class level</option>
                      {props.classLevels.map((level) => (
                        <option key={level.id} value={level.id}>
                          {level.name}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>

                <Field
                  label="Arm name (required)"
                  htmlFor={ids.armName}
                  error={errors.name?.message}
                  hint="For example A, B, Blue or Gold."
                >
                  <input
                    id={ids.armName}
                    type="text"
                    placeholder="A"
                    autoComplete="off"
                    aria-required="true"
                    aria-invalid={!!errors.name}
                    aria-describedby={
                      errors.name
                        ? `${ids.armName}-error`
                        : `${ids.armName}-hint`
                    }
                    className={cx(INPUT, borderFor(!!errors.name))}
                    {...register("name", {
                      validate: (value) =>
                        value.trim().length > 0 || "Enter an arm name",
                    })}
                  />
                </Field>

                {isSeniorClass && (
                  <Field
                    label="Academic track (required)"
                    htmlFor={ids.academicTrackId}
                    error={errors.academicTrackId?.message}
                    hint={
                      props.tracksLoading
                        ? "Loading active tracks…"
                        : "Required for senior secondary class arms."
                    }
                  >
                    <select
                      id={ids.academicTrackId}
                      aria-required="true"
                      aria-busy={props.tracksLoading}
                      aria-invalid={!!errors.academicTrackId}
                      aria-describedby={
                        errors.academicTrackId
                          ? `${ids.academicTrackId}-error`
                          : `${ids.academicTrackId}-hint`
                      }
                      disabled={props.tracksLoading}
                      className={cx(INPUT, borderFor(!!errors.academicTrackId))}
                      {...register("academicTrackId", {
                        required: "Select an academic track",
                      })}
                    >
                      <option value="">Select an academic track</option>
                      {editingArm?.academicTrackId &&
                        !props.tracks.some(
                          (track) => track.id === editingArm.academicTrackId,
                        ) && (
                          <option value={editingArm.academicTrackId} disabled>
                            {editingArm.track ?? "Existing assigned track"}{" "}
                            {props.tracksError
                              ? "(status unavailable)"
                              : "(inactive)"}
                          </option>
                        )}
                      {props.tracks.map((track) => (
                        <option key={track.id} value={track.id}>
                          {track.name}
                        </option>
                      ))}
                    </select>

                    {props.tracksError && (
                      <div
                        role="alert"
                        className="mt-space-sm flex items-center justify-between gap-space-sm rounded-control bg-error-container px-space-md py-space-sm text-xs text-on-error-container"
                      >
                        <span>{props.tracksError}</span>
                        <button
                          type="button"
                          onClick={props.onRetryTracks}
                          className={cx(
                            "shrink-0 rounded-control px-space-xs font-medium underline underline-offset-2",
                            FOCUS_RING,
                          )}
                        >
                          Retry
                        </button>
                      </div>
                    )}
                    {!props.tracksLoading &&
                      !props.tracksError &&
                      props.tracks.length === 0 && (
                        <p className="mt-space-sm text-xs text-on-surface-variant">
                          No active tracks are available. Create or activate a
                          track first.
                        </p>
                      )}
                  </Field>
                )}
              </>
            ) : (
              <>
                <Field
                  label="Class name (required)"
                  htmlFor={ids.className}
                  error={errors.name?.message}
                  hint="For example JSS 1 or SS 2."
                >
                  <input
                    id={ids.className}
                    type="text"
                    placeholder="JSS 1"
                    autoComplete="off"
                    aria-required="true"
                    aria-invalid={!!errors.name}
                    aria-describedby={
                      errors.name
                        ? `${ids.className}-error`
                        : `${ids.className}-hint`
                    }
                    className={cx(INPUT, borderFor(!!errors.name))}
                    {...register("name", {
                      validate: (value) =>
                        value.trim().length > 0 || "Enter a class name",
                    })}
                  />
                </Field>

                <div className="grid gap-space-lg sm:grid-cols-2">
                  <Field
                    label="Stage (required)"
                    htmlFor={ids.stage}
                    error={errors.stage?.message}
                  >
                    <select
                      id={ids.stage}
                      aria-required="true"
                      aria-invalid={!!errors.stage}
                      aria-describedby={
                        errors.stage ? `${ids.stage}-error` : undefined
                      }
                      className={cx(INPUT, borderFor(!!errors.stage))}
                      {...register("stage", { required: "Select a stage" })}
                    >
                      {CLASS_STAGES.map(({ value, label }) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field
                    label="Rank (required)"
                    htmlFor={ids.rank}
                    error={errors.rank?.message}
                    hint="Order within the stage."
                  >
                    <input
                      id={ids.rank}
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      aria-required="true"
                      aria-invalid={!!errors.rank}
                      aria-describedby={
                        errors.rank ? `${ids.rank}-error` : `${ids.rank}-hint`
                      }
                      className={cx(INPUT, "num", borderFor(!!errors.rank))}
                      {...register("rank", {
                        valueAsNumber: true,
                        validate: (value) =>
                          (Number.isInteger(value) && value >= 1) ||
                          "Enter a whole number of 1 or more",
                      })}
                    />
                  </Field>
                </div>
              </>
            )}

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
                Active
                <span
                  id={activeHintId}
                  className="mt-space-xs block text-xs text-on-surface-variant"
                >
                  {isArm
                    ? "Inactive arms are kept on file but left out of new timetables."
                    : "Inactive class levels are kept on file but left out of new timetables."}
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
                "Save"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
};

export default AddClass_armModal;
