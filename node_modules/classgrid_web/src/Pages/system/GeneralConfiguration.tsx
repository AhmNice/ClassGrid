import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import MainLayout from "../../layout/MainLayout";
import api from "../../lib/axios";
import { cx, FOCUS_RING, INPUT } from "../../utils/authUi";

interface TimetableConfigValues {
  defaultPeriodsPerWeek: number;
  defaultMaxPeriodsPerDay: number;
  defaultMaxConsecutiveBlocks: number;
  defaultMaxTeacherPeriodsPerWeek: number;
}

const DEFAULT_CONFIG: TimetableConfigValues = {
  defaultPeriodsPerWeek: 5,
  defaultMaxPeriodsPerDay: 2,
  defaultMaxConsecutiveBlocks: 3,
  defaultMaxTeacherPeriodsPerWeek: 25,
};

const GeneralConfiguration = () => {
  const [values, setValues] = useState(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .get<{ data: TimetableConfigValues }>("/timetable-config")
      .then(({ data }) => {
        if (active) setValues(data.data);
      })
      .catch(() => {
        if (active)
          setError("Could not load general configuration. Try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateValue = (field: keyof TimetableConfigValues, value: string) => {
    setValues((current) => ({ ...current, [field]: Number(value) }));
  };

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const { data } = await api.put<{ data: TimetableConfigValues }>(
        "/timetable-config",
        values,
      );
      setValues(data.data);
      toast.success("General configuration saved");
    } catch {
      setError("Could not save general configuration. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const fields: Array<{
    name: keyof TimetableConfigValues;
    label: string;
    description: string;
    max: number;
  }> = [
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

  return (
    <MainLayout>
      <div className="mx-auto w-full max-w-3xl space-y-space-xl">
        <header className="space-y-space-xs">
          <h1 className="font-heading text-2xl font-bold text-on-surface">
            General configuration
          </h1>
          <p className="text-sm text-on-surface-variant">
            Set school-wide defaults used by timetable and assignment workflows.
            More specific subject or teacher values can override these defaults.
          </p>
        </header>

        <form
          onSubmit={save}
          className="space-y-space-lg rounded-lg border border-outline-variant/40 bg-surface p-space-lg"
        >
          {loading ? (
            <p role="status" className="text-sm text-on-surface-variant">
              Loading configuration…
            </p>
          ) : (
            <>
              {error && (
                <p
                  role="alert"
                  className="rounded-sm bg-error-container p-space-md text-sm text-on-error-container"
                >
                  {error}
                </p>
              )}
              {fields.map((field) => (
                <div
                  key={field.name}
                  className="grid gap-space-xs sm:grid-cols-[minmax(0,1fr)_8rem] sm:items-center sm:gap-space-lg"
                >
                  <div>
                    <label
                      htmlFor={field.name}
                      className="text-sm font-medium text-on-surface"
                    >
                      {field.label}
                    </label>
                    <p className="mt-space-xs text-xs text-on-surface-variant">
                      {field.description}
                    </p>
                  </div>
                  <input
                    id={field.name}
                    type="number"
                    min={1}
                    max={field.max}
                    step={1}
                    required
                    value={values[field.name]}
                    onChange={(event) =>
                      updateValue(field.name, event.target.value)
                    }
                    className={cx(INPUT, "border-(--input-border)", FOCUS_RING)}
                  />
                </div>
              ))}
              <div className="flex justify-end border-t border-outline-variant/30 pt-space-lg">
                <button
                  type="submit"
                  disabled={saving}
                  className={cx(
                    "rounded-sm bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60",
                    FOCUS_RING,
                  )}
                >
                  {saving ? "Saving…" : "Save configuration"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </MainLayout>
  );
};

export default GeneralConfiguration;
