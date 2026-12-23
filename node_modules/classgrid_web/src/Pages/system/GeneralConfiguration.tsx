import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, Loader2, RotateCw } from "lucide-react";
import MainLayout from "../../layout/MainLayout";
import api from "../../lib/axios";
import { borderFor, cx, FOCUS_RING, INPUT } from "../../utils/authUi";

/* ---------------------------------- types --------------------------------- */

interface TimetableConfigValues {
  defaultPeriodsPerWeek: number;
  defaultMaxPeriodsPerDay: number;
  defaultMaxConsecutiveBlocks: number;
  defaultMaxTeacherPeriodsPerWeek: number;
  morningStartTime: string;
  afternoonStartTime: string;
}

type FieldName = keyof TimetableConfigValues;
type NumberFieldName = Exclude<
  FieldName,
  "morningStartTime" | "afternoonStartTime"
>;

/** The form keeps everything as text so an emptied box stays empty. */
type FormState = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

/* -------------------------------- constants ------------------------------- */

const LOAD_ERROR = "Could not load general configuration. Try again.";
const SAVE_ERROR = "Could not save general configuration. Please try again.";

const NUMBER_FIELDS: {
  name: NumberFieldName;
  label: string;
  description: string;
  max: number;
}[] = [
  {
    name: "defaultPeriodsPerWeek",
    label: "Default periods per week",
    description:
      "Default weekly allocation for a subject when it has no subject-specific value.",
    max: 40,
  },
  {
    name: "defaultMaxPeriodsPerDay",
    label: "Maximum periods per day",
    description:
      "Default daily teaching-period limit for a class or teacher when no specific limit is set.",
    max: 24,
  },
  {
    name: "defaultMaxConsecutiveBlocks",
    label: "Maximum consecutive periods",
    description:
      "Default limit on consecutive teaching periods before a break.",
    max: 24,
  },
  {
    name: "defaultMaxTeacherPeriodsPerWeek",
    label: "Maximum teacher periods per week",
    description:
      "Default weekly teaching load limit for a teacher when no specific limit is set.",
    max: 168,
  },
];

const TIME_FIELDS: {
  name: "morningStartTime" | "afternoonStartTime";
  label: string;
  description: string;
}[] = [
  {
    name: "morningStartTime",
    label: "Morning start time",
    description: "When the first session of the day begins.",
  },
  {
    name: "afternoonStartTime",
    label: "Afternoon start time",
    description:
      "When the afternoon session begins. Must be after the morning start.",
  },
];

/* --------------------------------- helpers -------------------------------- */

const toForm = (values: TimetableConfigValues): FormState => ({
  defaultPeriodsPerWeek: String(values.defaultPeriodsPerWeek),
  defaultMaxPeriodsPerDay: String(values.defaultMaxPeriodsPerDay),
  defaultMaxConsecutiveBlocks: String(values.defaultMaxConsecutiveBlocks),
  defaultMaxTeacherPeriodsPerWeek: String(
    values.defaultMaxTeacherPeriodsPerWeek,
  ),
  morningStartTime: values.morningStartTime,
  afternoonStartTime: values.afternoonStartTime,
});

const toValues = (form: FormState): TimetableConfigValues => ({
  defaultPeriodsPerWeek: Number(form.defaultPeriodsPerWeek),
  defaultMaxPeriodsPerDay: Number(form.defaultMaxPeriodsPerDay),
  defaultMaxConsecutiveBlocks: Number(form.defaultMaxConsecutiveBlocks),
  defaultMaxTeacherPeriodsPerWeek: Number(form.defaultMaxTeacherPeriodsPerWeek),
  morningStartTime: form.morningStartTime,
  afternoonStartTime: form.afternoonStartTime,
});

const apiMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data
    ?.message ?? fallback;

const validate = (form: FormState): FormErrors => {
  const errors: FormErrors = {};

  for (const { name, max } of NUMBER_FIELDS) {
    const text = form[name].trim();
    const number = Number(text);
    if (text === "") errors[name] = "Enter a number";
    else if (!Number.isInteger(number) || number < 1 || number > max) {
      errors[name] = `Enter a whole number from 1 to ${max}`;
    }
  }

  if (!form.morningStartTime) errors.morningStartTime = "Choose a start time";
  if (!form.afternoonStartTime) {
    errors.afternoonStartTime = "Choose a start time";
  } else if (
    form.morningStartTime &&
    form.afternoonStartTime <= form.morningStartTime
  ) {
    errors.afternoonStartTime = "Must be later than the morning start";
  }

  return errors;
};

/* ---------------------------------- row ----------------------------------- */

interface RowProps {
  name: FieldName;
  label: string;
  description: string;
  error?: string;
  children: (describedBy: string) => React.ReactNode;
}

const Row = ({ name, label, description, error, children }: RowProps) => {
  const descId = `${name}-description`;
  const errorId = `${name}-error`;
  return (
    <div className="grid gap-space-xs sm:grid-cols-[minmax(0,1fr)_9rem] sm:items-start sm:gap-space-lg">
      <div>
        <label htmlFor={name} className="text-sm font-medium text-on-surface">
          {label}
        </label>
        <p id={descId} className="mt-space-xs text-xs text-on-surface-variant">
          {description}
        </p>
      </div>
      <div>
        {children(error ? `${descId} ${errorId}` : descId)}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="mt-space-xs text-xs text-error"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
};

/* ---------------------------------- page ---------------------------------- */

const GeneralConfiguration = () => {
  const [saved, setSaved] = useState<TimetableConfigValues | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    api
      .get<{ data: TimetableConfigValues }>("/timetable-config")
      .then(({ data }) => {
        if (!active) return;
        setSaved(data.data);
        setForm(toForm(data.data));
      })
      .catch((error) => {
        if (active) setLoadError(apiMessage(error, LOAD_ERROR));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const isDirty = useMemo(
    () =>
      !!form &&
      !!saved &&
      (Object.keys(form) as FieldName[]).some(
        (key) => form[key] !== toForm(saved)[key],
      ),
    [form, saved],
  );

  const updateValue = (field: FieldName, value: string) => {
    setForm((current) => (current ? { ...current, [field]: value } : current));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || saving) return;
    setSaveError(null);

    const found = validate(form);
    setErrors(found);
    const firstInvalid = [...NUMBER_FIELDS, ...TIME_FIELDS]
      .map((f) => f.name)
      .find((name) => found[name]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put<{ data: TimetableConfigValues }>(
        "/timetable-config",
        toValues(form),
      );
      setSaved(data.data);
      setForm(toForm(data.data));
      toast.success("General configuration saved");
    } catch (error) {
      setSaveError(apiMessage(error, SAVE_ERROR));
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------- render body ----------------------------- */

  const renderBody = () => {
    if (loading) {
      return (
        <div
          role="status"
          aria-busy="true"
          className="space-y-space-lg rounded-card border border-border bg-surface p-space-lg shadow-card"
        >
          <span className="sr-only">Loading configuration…</span>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} aria-hidden="true" className="skeleton h-12" />
          ))}
        </div>
      );
    }

    // Never show the form with made-up defaults: saving them would overwrite real settings.
    if (loadError || !form) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-space-md rounded-card border border-error/40 bg-error-container px-space-lg py-space-md text-sm text-on-error-container"
        >
          <p className="flex items-center gap-space-sm">
            <AlertTriangle size={16} aria-hidden="true" className="shrink-0" />
            {loadError ?? LOAD_ERROR}
          </p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className={cx(
              "inline-flex cursor-pointer items-center gap-space-xs rounded-control px-space-sm py-space-xs font-medium hover:underline",
              FOCUS_RING,
            )}
          >
            <RotateCw size={14} aria-hidden="true" />
            Try again
          </button>
        </div>
      );
    }

    return (
      <form
        ref={formRef}
        onSubmit={save}
        noValidate
        className="rounded-card border border-border bg-surface shadow-card"
      >
        <div className="space-y-space-xl p-space-lg">
          {saveError && (
            <p
              role="alert"
              className="flex items-start gap-space-sm rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
            >
              <AlertTriangle
                size={16}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              {saveError}
            </p>
          )}

          <fieldset className="space-y-space-lg">
            <legend className="mb-space-md text-sm font-semibold text-on-surface">
              Scheduling defaults
            </legend>
            {NUMBER_FIELDS.map(({ name, label, description, max }) => (
              <Row
                key={name}
                name={name}
                label={label}
                description={description}
                error={errors[name]}
              >
                {(describedBy) => (
                  <input
                    id={name}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={max}
                    step={1}
                    value={form[name]}
                    onChange={(e) => updateValue(name, e.target.value)}
                    aria-required="true"
                    aria-invalid={!!errors[name]}
                    aria-describedby={describedBy}
                    className={cx(
                      INPUT,
                      "num",
                      borderFor(!!errors[name]),
                      FOCUS_RING,
                    )}
                  />
                )}
              </Row>
            ))}
          </fieldset>

          <fieldset className="space-y-space-lg border-t border-border pt-space-xl">
            <legend className="mb-space-md text-sm font-semibold text-on-surface">
              School day
            </legend>
            {TIME_FIELDS.map(({ name, label, description }) => (
              <Row
                key={name}
                name={name}
                label={label}
                description={description}
                error={errors[name]}
              >
                {(describedBy) => (
                  <input
                    id={name}
                    type="time"
                    value={form[name]}
                    onChange={(e) => updateValue(name, e.target.value)}
                    aria-required="true"
                    aria-invalid={!!errors[name]}
                    aria-describedby={describedBy}
                    className={cx(
                      INPUT,
                      "num",
                      borderFor(!!errors[name]),
                      FOCUS_RING,
                    )}
                  />
                )}
              </Row>
            ))}
          </fieldset>
        </div>

        <div className="flex items-center justify-end gap-space-md border-t border-border px-space-lg py-space-md">
          {isDirty && !saving && (
            <p className="text-xs text-on-surface-variant">Unsaved changes</p>
          )}
          <button
            type="submit"
            disabled={saving || !isDirty}
            className={cx(
              "inline-flex items-center gap-space-sm rounded-control bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none",
              FOCUS_RING,
            )}
          >
            {saving ? (
              <>
                <Loader2
                  size={16}
                  aria-hidden="true"
                  className="motion-safe:animate-spin"
                />
                Saving…
              </>
            ) : (
              "Save configuration"
            )}
          </button>
        </div>
      </form>
    );
  };

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-3xl space-y-space-xl">
        <header className="space-y-space-xs">
          <h1 className="font-heading text-2xl font-semibold text-on-surface">
            General configuration
          </h1>
          <p className="text-sm text-on-surface-variant">
            Set school-wide defaults used by timetable and assignment workflows.
            More specific subject or teacher values can override these defaults.
          </p>
        </header>

        {renderBody()}
      </div>
    </MainLayout>
  );
};

export default GeneralConfiguration;
