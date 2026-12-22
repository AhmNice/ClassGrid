import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Check,
  CircleX,
  Clock3,
  Loader2,
  Play,
  RotateCw,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import api from "../../lib/axios";
import { borderFor, cx, FOCUS_RING, INPUT } from "../../utils/authUi";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useAuthStore } from "../../store/auth.store";
import type { CurrentAcademicSession } from "../../interface/AcademicSession.interface";
import type { ITimetableGenerationStatus } from "../../interface/TimetableGeneration.interface";
import type { IPeriod } from "../../interface/period.interface";
import type {
  DayOfWeek,
  IPeriodSchedule,
} from "../../interface/schedule.interface";
import type { ITeachingAssignment } from "../../interface/Teaching-assignment.interface";

/* -------------------------------- constants ------------------------------- */

const ACTIVE_GENERATION_KEY = "activeTimetableGenerationId";
const POLL_INTERVAL_MS = 2_000;

const STEPS = ["Queued", "Generating", "Ready"] as const;

/** Index of the step in progress. 3 means every step is done. */
const activeStepFor = (status: ITimetableGenerationStatus["status"]) =>
  status === "PENDING" ? 0 : status === "RUNNING" ? 1 : 3;

const BUTTON_PRIMARY =
  "inline-flex items-center gap-space-xs rounded-control bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none";

const BUTTON_LINK =
  "inline-flex cursor-pointer items-center gap-space-xs rounded-control px-space-sm py-space-xs text-sm font-medium hover:underline";

/* --------------------------------- helpers -------------------------------- */

/** The message the API sent, or the fallback. */
const apiMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data
    ?.message ?? fallback;

/** "FIRST" -> "First", "STANDARD_DAY" -> "Standard Day" */
const titleCase = (value: string) =>
  value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");

/** "FIRST" -> "First Term" */
const termLabel = (name: string) => `${titleCase(name)} Term`;

interface GenerationPreview {
  assignmentCount: number;
  lessonPeriodCount: number;
  schedules: Array<{
    id: string;
    name: string;
    days: string[];
    lessonPeriodCount: number;
  }>;
}

/* ---------------------------------- page ---------------------------------- */

const GeneratorIndex = () => {
  const navigate = useNavigate();
  const schoolId = useAuthStore((state) => state.user?.schoolId);
  const getCurrentSession = useAcademicSessionStore(
    (state) => state.getCurrentSession,
  );

  const [session, setSession] = useState<CurrentAcademicSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [termId, setTermId] = useState("");
  /** null = the user has not typed a name, so one is suggested from the term. */
  const [customName, setCustomName] = useState<string | null>(null);
  const [generationId, setGenerationId] = useState(() =>
    window.localStorage.getItem(ACTIVE_GENERATION_KEY),
  );
  const [generation, setGeneration] =
    useState<ITimetableGenerationStatus | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewReloadKey, setPreviewReloadKey] = useState(0);
  const [generationPreview, setGenerationPreview] =
    useState<GenerationPreview | null>(null);

  /* ------------------------------ load session ----------------------------- */

  useEffect(() => {
    let active = true;
    getCurrentSession()
      .then((result) => {
        if (!active) return;
        if (!result.success || !result.data) {
          setSessionError(
            result.message || "Could not load the current session.",
          );
        } else {
          setSession(result.data);
          const terms = result.data.terms ?? [];
          setTermId(
            terms.find((term) => term.isCurrent)?.id ?? terms[0]?.id ?? "",
          );
        }
      })
      .catch(() => {
        if (active) setSessionError("Could not load the current session.");
      })
      .finally(() => {
        if (active) setSessionLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getCurrentSession, reloadKey]);

  /* ----------------------------- load preview data ------------------------- */

  useEffect(() => {
    if (!session?.id) return;
    if (!schoolId) {
      setPreviewError("Could not identify the school schedule.");
      setPreviewLoading(false);
      return;
    }

    let active = true;
    setPreviewLoading(true);
    setPreviewError(null);
    setGenerationPreview(null);

    const loadPreview = async () => {
      try {
        const [
          assignmentResponse,
          periodResponse,
          scheduleResponse,
          daysResponse,
        ] = await Promise.all([
          api.get<{ data?: ITeachingAssignment[] }>("/assignments/teaching", {
            params: { sessionId: session.id, isActive: true },
          }),
          api.get<{ data?: IPeriod[] }>("/periods"),
          api.get<{ data?: IPeriodSchedule[] }>("/period-schedules"),
          api.get<{ data?: { workingDays?: DayOfWeek[] } }>(
            `/schools/${schoolId}/working-days`,
          ),
        ]);

        const assignments = assignmentResponse.data.data;
        const periods = periodResponse.data.data;
        const periodSchedules = scheduleResponse.data.data;
        const workingDays = daysResponse.data.data?.workingDays;
        if (
          !Array.isArray(assignments) ||
          !Array.isArray(periods) ||
          !Array.isArray(periodSchedules) ||
          !Array.isArray(workingDays)
        ) {
          throw new Error("Generation inputs were incomplete.");
        }

        const schedules = periodSchedules
          .filter(
            (schedule) =>
              schedule.isActive &&
              schedule.applicableDays.some((day) => workingDays.includes(day)),
          )
          .map((schedule) => ({
            id: schedule.id,
            name: titleCase(schedule.name),
            days: schedule.applicableDays
              .filter((day) => workingDays.includes(day))
              .map(titleCase),
            lessonPeriodCount: periods.filter(
              (period) =>
                period.isActive &&
                period.kind === "LESSON" &&
                period.periodScheduleId === schedule.id,
            ).length,
          }));

        if (!active) return;
        setGenerationPreview({
          assignmentCount: assignments.length,
          lessonPeriodCount: schedules.reduce(
            (total, schedule) => total + schedule.lessonPeriodCount,
            0,
          ),
          schedules,
        });
      } catch (error) {
        if (!active) return;
        setPreviewError(
          apiMessage(error, "Could not load the generation inputs."),
        );
      } finally {
        if (active) setPreviewLoading(false);
      }
    };

    void loadPreview();
    return () => {
      active = false;
    };
  }, [previewReloadKey, schoolId, session?.id]);

  /* -------------------------------- polling -------------------------------- */

  useEffect(() => {
    if (!generationId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const stopTracking = () => {
      window.localStorage.removeItem(ACTIVE_GENERATION_KEY);
      setGenerationId(null);
    };

    const poll = async () => {
      try {
        const response = await api.get<{
          success: boolean;
          data?: ITimetableGenerationStatus;
          message?: string;
        }>(`/timetables/generations/${generationId}`);
        const status = response.data.data;
        if (!status) throw new Error("Generation status was missing.");
        if (!active) return;

        setGeneration(status);
        setGenerationError(null);
        if (status.status === "SUCCEEDED" && status.timetableId) {
          stopTracking();
          toast.success("Your timetable is ready.");
          navigate(`/timetables/${status.timetableId}`);
          return;
        }
        if (status.status === "FAILED" || status.status === "CANCELLED") {
          stopTracking();
          return;
        }
      } catch (error) {
        if (!active) return;
        const statusCode = (error as { response?: { status?: number } })
          ?.response?.status;
        setGenerationError(
          apiMessage(error, "Could not check generation progress."),
        );
        if (statusCode === 404) {
          stopTracking();
          return;
        }
      }

      if (active) timer = setTimeout(poll, POLL_INTERVAL_MS);
    };

    void poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [generationId, navigate]);

  /* ------------------------------ derived state ---------------------------- */

  const terms = session?.terms ?? [];
  const selectedTerm = terms.find((term) => term.id === termId);
  const name =
    customName ??
    (selectedTerm ? `${termLabel(selectedTerm.name)} timetable` : "");

  const isGenerating =
    generationId !== null ||
    generation?.status === "PENDING" ||
    generation?.status === "RUNNING";
  const locked = isGenerating || submitting;
  const canSubmit = !!termId && name.trim().length > 0 && !locked;

  /* -------------------------------- actions -------------------------------- */

  const submitGeneration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setGenerationError(null);
    try {
      const response = await api.post<{
        success: boolean;
        data?: ITimetableGenerationStatus;
      }>("/timetables/generate", { termId, name: name.trim() });
      const accepted = response.data.data;
      if (!accepted) throw new Error("The generation request was not queued.");

      window.localStorage.setItem(ACTIVE_GENERATION_KEY, accepted.id);
      setGeneration(accepted);
      setGenerationId(accepted.id);
      toast.success("Generation started. You can leave this page safely.");
    } catch (error) {
      setGenerationError(
        apiMessage(error, "Could not start timetable generation."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const retrySession = () => {
    setSessionError(null);
    setSessionLoading(true);
    setReloadKey((k) => k + 1);
  };

  /* ------------------------------ status panel ----------------------------- */

  const renderStatus = () => {
    // Resuming a saved run: nothing to show until the first check returns.
    if (!generation && generationId) {
      return (
        <div
          role="status"
          className="overflow-hidden rounded-card border border-border bg-surface-container-low shadow-card"
        >
          <div className="progress-line" aria-hidden="true" />
          <div className="flex flex-col gap-space-xs p-space-lg">
            <h2 className="font-heading text-lg font-semibold text-on-surface">
              Checking your last generation…
            </h2>
            <p className="text-sm text-on-surface-variant">
              A timetable run is already in progress for this school.
            </p>
            {generationError && (
              <p className="text-sm text-error">
                {generationError} Still checking for updates…
              </p>
            )}
          </div>
        </div>
      );
    }

    if (!generation) return null;

    const { status } = generation;
    const inProgress = status === "PENDING" || status === "RUNNING";
    const failed = status === "FAILED";
    const cancelled = status === "CANCELLED";
    const succeeded = status === "SUCCEEDED";
    const activeStep = activeStepFor(status);

    const title =
      status === "PENDING"
        ? "Queued for generation"
        : status === "RUNNING"
          ? "Building your timetable"
          : succeeded
            ? "Timetable ready"
            : failed
              ? "Generation failed"
              : "Generation cancelled";

    const body =
      status === "PENDING"
        ? "Your request is in the queue and will start shortly."
        : status === "RUNNING"
          ? "This can take a few minutes. The job keeps running if you leave; return to this page to pick it up."
          : succeeded
            ? "Your new timetable has been created."
            : failed
              ? "Check the reason below, then generate again."
              : "This run was stopped before it finished. You can start a new one.";

    const mutedText = failed
      ? "text-on-error-container"
      : "text-on-surface-variant";

    return (
      <div
        role={failed ? "alert" : "status"}
        className={cx(
          "overflow-hidden rounded-card border shadow-card",
          failed
            ? "border-error/40 bg-error-container text-on-error-container"
            : "border-border bg-surface-container-low text-on-surface",
        )}
      >
        {inProgress && <div className="progress-line" aria-hidden="true" />}

        <div className="flex flex-col gap-space-lg p-space-lg">
          <div className="flex items-start justify-between gap-space-md">
            <div className="flex min-w-0 items-start gap-space-sm">
              {failed && (
                <CircleX
                  size={20}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0"
                />
              )}
              <div className="min-w-0">
                <h2 className="font-heading text-lg font-semibold">{title}</h2>
                <p className={cx("mt-space-xs max-w-prose text-sm", mutedText)}>
                  {body}
                </p>
              </div>
            </div>

            {(failed || cancelled) && (
              <button
                type="button"
                onClick={() => setGeneration(null)}
                className={cx("shrink-0", BUTTON_LINK, FOCUS_RING)}
              >
                Dismiss
              </button>
            )}
          </div>

          {!failed && !cancelled && (
            <ol
              className="flex items-center gap-space-sm"
              aria-label="Progress"
            >
              {STEPS.map((label, i) => {
                const done = i < activeStep;
                const current = i === activeStep;
                return (
                  <li
                    key={label}
                    aria-current={current ? "step" : undefined}
                    className={cx(
                      "flex items-center gap-space-sm",
                      i < STEPS.length - 1 && "flex-1",
                    )}
                  >
                    <span
                      className={cx(
                        "num grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs",
                        done && "border-primary bg-primary text-on-primary",
                        current &&
                          "border-primary-accent bg-primary-container text-on-primary-container",
                        !done &&
                          !current &&
                          "border-border-strong text-on-surface-variant",
                      )}
                    >
                      {done ? (
                        <Check size={14} aria-hidden="true" />
                      ) : current ? (
                        <Loader2
                          size={14}
                          className="animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span
                      className={cx(
                        "text-sm",
                        done || current
                          ? "font-medium text-on-surface"
                          : "text-on-surface-variant",
                      )}
                    >
                      {label}
                      <span className="sr-only">
                        {done ? " (done)" : current ? " (in progress)" : ""}
                      </span>
                    </span>
                    {i < STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={cx(
                          "h-px flex-1",
                          done ? "bg-primary" : "bg-border-strong",
                        )}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          {generation.error && (
            <p className={cx("text-sm", failed ? "font-medium" : mutedText)}>
              {generation.error}
            </p>
          )}

          {succeeded && generation.timetableId && (
            <Link
              to={`/timetables/${generation.timetableId}`}
              className={cx(BUTTON_PRIMARY, "w-fit", FOCUS_RING)}
            >
              Open timetable
            </Link>
          )}

          {generationError && generationId && (
            <p
              role="alert"
              className={cx("text-sm", failed ? mutedText : "text-error")}
            >
              {generationError} Still checking for updates…
            </p>
          )}
        </div>
      </div>
    );
  };

  /** A failed start has no status object, so it needs its own alert. */
  const renderStartError = () => {
    if (generation || generationId || !generationError) return null;
    return (
      <p
        role="alert"
        className="flex items-start gap-space-sm rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
      >
        <AlertTriangle
          size={16}
          aria-hidden="true"
          className="mt-0.5 shrink-0"
        />
        {generationError}
      </p>
    );
  };

  /* ---------------------------------- form --------------------------------- */

  const renderForm = () => {
    if (sessionLoading) {
      return (
        <div
          role="status"
          aria-busy="true"
          className="flex flex-col gap-space-lg rounded-card border border-border bg-surface p-space-lg shadow-card"
        >
          <span className="sr-only">Loading current academic session…</span>
          <div aria-hidden="true" className="skeleton h-4 w-16" />
          <div aria-hidden="true" className="grid gap-space-sm sm:grid-cols-3">
            <div className="skeleton h-14" />
            <div className="skeleton h-14" />
            <div className="skeleton h-14" />
          </div>
          <div aria-hidden="true" className="skeleton h-4 w-32" />
          <div aria-hidden="true" className="skeleton h-10" />
        </div>
      );
    }

    if (sessionError) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-space-md rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
        >
          <p>{sessionError}</p>
          <button
            type="button"
            onClick={retrySession}
            className={cx(BUTTON_LINK, FOCUS_RING)}
          >
            <RotateCw size={14} aria-hidden="true" />
            Try again
          </button>
        </div>
      );
    }

    if (terms.length === 0) {
      return (
        <p
          role="status"
          className="rounded-card border border-dashed border-border-strong p-space-xl text-center text-sm text-on-surface-variant"
        >
          The current academic session has no terms to generate a timetable for.
          Add a term first.
        </p>
      );
    }

    return (
      <form
        onSubmit={submitGeneration}
        className="rounded-card border border-border bg-surface shadow-card"
      >
        <fieldset
          disabled={locked}
          className="flex min-w-0 flex-col gap-space-lg border-0 p-space-lg"
        >
          <fieldset className="min-w-0 border-0 p-0">
            <legend className="mb-space-sm p-0 text-sm font-medium text-on-surface">
              Term (required)
            </legend>
            <div className="grid gap-space-sm sm:grid-cols-3">
              {terms.map((term) => {
                const checked = term.id === termId;
                return (
                  <label
                    key={term.id}
                    className={cx(
                      "flex cursor-pointer items-center justify-between gap-space-sm rounded-control border p-space-md transition-colors motion-reduce:transition-none",
                      "has-disabled:cursor-not-allowed has-disabled:opacity-60",
                      "has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-surface",
                      checked
                        ? "border-primary-accent bg-primary-soft"
                        : "border-border-strong hover:bg-surface-container-low",
                    )}
                  >
                    <input
                      type="radio"
                      name="generation-term"
                      value={term.id}
                      checked={checked}
                      onChange={() => setTermId(term.id)}
                      className="sr-only"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-on-surface">
                        {termLabel(term.name)}
                      </span>
                      {term.isCurrent && (
                        <span className="mt-space-xs inline-block rounded-full bg-primary-container px-space-sm py-px text-xs font-medium text-on-primary-container">
                          Current
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cx(
                        "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                        checked
                          ? "border-primary bg-primary text-on-primary"
                          : "border-outline",
                      )}
                    >
                      {checked && <Check size={12} />}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-space-xs">
            <label
              htmlFor="generation-name"
              className="text-sm font-medium text-on-surface"
            >
              Timetable name (required)
            </label>
            <input
              id="generation-name"
              value={name}
              onChange={(event) => setCustomName(event.target.value)}
              maxLength={120}
              required
              aria-required="true"
              autoComplete="off"
              className={cx(INPUT, borderFor(false))}
            />
          </div>

          <div className="flex justify-end border-t border-border pt-space-lg">
            <button
              type="submit"
              disabled={!canSubmit}
              className={cx(BUTTON_PRIMARY, FOCUS_RING)}
            >
              {submitting || isGenerating ? (
                <Loader2
                  size={14}
                  className="animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Play size={14} aria-hidden="true" />
              )}
              {submitting
                ? "Submitting…"
                : isGenerating
                  ? "Generating…"
                  : "Generate timetable"}
            </button>
          </div>
        </fieldset>
      </form>
    );
  };

  /* ------------------------------- preview panel --------------------------- */

  const renderGenerationPreview = () => {
    if (!selectedTerm || !session) return null;

    const previewItems = [
      {
        icon: BookOpen,
        title: "Active teaching assignments",
        description: "Active assignments from the selected academic session.",
      },
      {
        icon: CalendarDays,
        title: "School schedule",
        description:
          "Active lesson periods from schedules covering school working days. Breaks are excluded.",
      },
      {
        icon: UsersRound,
        title: "Teacher availability",
        description:
          "Unavailable slots are blocked; preferred slots are favored.",
      },
      {
        icon: SlidersHorizontal,
        title: "Timetable limits",
        description:
          "Daily and consecutive-period caps, plus each teacher’s weekly maximum.",
      },
    ];

    const missing: string[] = [];
    if (generationPreview) {
      if (generationPreview.assignmentCount === 0) {
        missing.push("no active teaching assignments");
      }
      if (generationPreview.lessonPeriodCount === 0) {
        missing.push("no active lesson periods");
      }
    }

    return (
      <aside
        aria-labelledby="generation-preview-title"
        className="h-fit rounded-card border border-border bg-surface p-space-lg shadow-card"
      >
        <div className="flex items-center gap-space-sm">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-primary-container text-on-primary-container">
            <Clock3 size={18} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="generation-preview-title"
              className="font-heading text-base font-semibold text-on-surface"
            >
              Generation preview
            </h2>
            <p className="text-sm text-on-surface-variant">
              Here’s what this run will use.
            </p>
          </div>
        </div>

        <div className="mt-space-lg rounded-control bg-surface-container-low p-space-md">
          <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">
            Timetable
          </p>
          <p className="mt-space-xs break-words text-sm font-medium text-on-surface">
            {name.trim() || "Name your timetable"}
          </p>
          <p className="mt-space-xs text-sm text-on-surface-variant">
            {session.sessionName} · {termLabel(selectedTerm.name)}
          </p>
        </div>

        <section
          aria-labelledby="generation-resources-title"
          className="mt-space-lg"
        >
          <h3
            id="generation-resources-title"
            className="mb-space-sm text-sm font-semibold text-on-surface"
          >
            What will be used
          </h3>

          {previewLoading ? (
            <div role="status" aria-busy="true">
              <span className="sr-only">
                Loading assignments and school schedules…
              </span>
              <div aria-hidden="true" className="grid grid-cols-3 gap-space-sm">
                <div className="skeleton h-20" />
                <div className="skeleton h-20" />
                <div className="skeleton h-20" />
              </div>
            </div>
          ) : previewError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-space-sm rounded-control border border-error/40 bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
            >
              <p>{previewError}</p>
              <button
                type="button"
                onClick={() => setPreviewReloadKey((key) => key + 1)}
                className={cx(BUTTON_LINK, FOCUS_RING)}
              >
                <RotateCw size={14} aria-hidden="true" />
                Try again
              </button>
            </div>
          ) : generationPreview ? (
            <>
              {missing.length > 0 && (
                <p
                  role="status"
                  className="mb-space-md flex items-start gap-space-sm rounded-control border border-warning/40 bg-warning-container px-space-md py-space-sm text-xs text-on-warning-container"
                >
                  <AlertTriangle
                    size={14}
                    aria-hidden="true"
                    className="mt-px shrink-0"
                  />
                  This run has {missing.join(" and ")}, so it is unlikely to
                  produce a timetable.
                </p>
              )}

              <dl className="grid grid-cols-3 gap-space-sm">
                <div className="rounded-control bg-surface-container-low p-space-sm">
                  <dt className="text-xs text-on-surface-variant">
                    Assignments
                  </dt>
                  <dd className="num mt-space-xs font-mono text-lg font-semibold text-on-surface">
                    {generationPreview.assignmentCount}
                  </dd>
                  <dd className="text-xs text-on-surface-variant">active</dd>
                </div>
                <div className="rounded-control bg-surface-container-low p-space-sm">
                  <dt className="text-xs text-on-surface-variant">
                    Lesson periods
                  </dt>
                  <dd className="num mt-space-xs font-mono text-lg font-semibold text-on-surface">
                    {generationPreview.lessonPeriodCount}
                  </dd>
                  <dd className="text-xs text-on-surface-variant">
                    breaks excluded
                  </dd>
                </div>
                <div className="rounded-control bg-surface-container-low p-space-sm">
                  <dt className="text-xs text-on-surface-variant">Schedules</dt>
                  <dd className="num mt-space-xs font-mono text-lg font-semibold text-on-surface">
                    {generationPreview.schedules.length}
                  </dd>
                  <dd className="text-xs text-on-surface-variant">active</dd>
                </div>
              </dl>

              <h4 className="mb-space-xs mt-space-md text-xs font-medium text-on-surface">
                Period schedules in use
              </h4>
              {generationPreview.schedules.length > 0 ? (
                <ul className="flex flex-col gap-space-xs">
                  {generationPreview.schedules.map((schedule) => (
                    <li
                      key={schedule.id}
                      className="flex items-start justify-between gap-space-sm text-xs"
                    >
                      <span className="min-w-0 text-on-surface">
                        <span className="block font-medium">
                          {schedule.name}
                        </span>
                        <span className="text-on-surface-variant">
                          {schedule.days.join(", ")}
                        </span>
                      </span>
                      <span className="num shrink-0 text-on-surface-variant">
                        {schedule.lessonPeriodCount}{" "}
                        {schedule.lessonPeriodCount === 1
                          ? "lesson period"
                          : "lesson periods"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  No active period schedules apply to the school’s working days.
                </p>
              )}
            </>
          ) : null}
        </section>

        <h3 className="mb-space-sm mt-space-lg text-sm font-semibold text-on-surface">
          Generator inputs
        </h3>
        <ul className="flex flex-col gap-space-md">
          {previewItems.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex items-start gap-space-sm">
              <Icon
                size={16}
                className="mt-0.5 shrink-0 text-on-surface-variant"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-medium text-on-surface">{title}</p>
                <p className="mt-px text-xs leading-relaxed text-on-surface-variant">
                  {description}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-space-lg border-t border-border pt-space-md text-xs leading-relaxed text-on-surface-variant">
          The latest saved assignments, schedule, availability, and school
          limits are used when you queue the job.
        </p>
      </aside>
    );
  };

  /* --------------------------------- render -------------------------------- */

  return (
    <MainLayout>
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-space-lg">
        <TitleCard
          title="Generate timetable"
          description="Queue a timetable generation job. You can keep working while it runs."
          secondaryAction={{
            label: "Previous generations",
            to: "/generator/previous",
          }}
          onButtonClick={() => navigate("/timetables/generations")}
          showActionButton={false}
        />

        {renderStatus()}
        {renderStartError()}

        <div className="grid gap-space-lg lg:grid-cols-[minmax(0,1.35fr)_minmax(16rem,0.8fr)] lg:items-start">
          {renderForm()}
          {renderGenerationPreview()}
        </div>
      </section>
    </MainLayout>
  );
};

export default GeneratorIndex;
