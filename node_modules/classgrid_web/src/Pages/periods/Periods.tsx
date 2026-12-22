import { useEffect, useMemo, useState } from "react";
import { PlusCircle, SquareLibrary, WandSparkles } from "lucide-react";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import ConfirmModal from "../../components/modal/ConfirmModal";
import PeriodModal from "../../components/modal/PeriodModal";
import PeriodGeneratorModal, {
  type GeneratedPeriod,
  type GeneratorSettings,
} from "../../components/modal/PeriodGeneratorModal";
import PeriodTimeline from "../../components/PeriodTimeline";
import { cx } from "../../utils/authUi";
import { usePeriodStore } from "../../store/period.store";
import type { IPeriod } from "../../interface/period.interface";
import {
  buildScheduleOptions,
  durationOf,
  formatDuration,
  groupOf,
  sortPeriods,
} from "../../utils/PeriodUtils";

// Display names for schedules, keyed by schedule id. Until the page loads names
// from the API, add one line per schedule, for example:
//   "237e91aa-194c-416b-a418-4725fb58a7cd": "Standard Instructional Day",
// A schedule with no name here shows as "Schedule 1", "Schedule 2"…
const SCHEDULE_NAMES: Record<string, string> = {};

/* ------------------------- generator: pure helpers ------------------------ */
// These have no React in them. Move them to utils/PeriodUtils.ts to unit test them.

const MINUTES_PER_DAY = 24 * 60;

const DEFAULT_WEEKDAY: GeneratorSettings = {
  startTime: "08:00",
  lessonMinutes: 40,
  lessonCount: 8,
  breakAfter: "4",
  breakMinutes: 30,
};
const DEFAULT_FRIDAY: GeneratorSettings = {
  startTime: "08:00",
  lessonMinutes: 35,
  lessonCount: 6,
  breakAfter: "3",
  breakMinutes: 20,
};

const minutesAt = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};

const timeAt = (value: number) =>
  `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;

const isWholeNumber = (n: number, min: number, max: number) =>
  Number.isInteger(n) && n >= min && n <= max;

/** A message for the first problem found, or null when the settings are usable. */
const validateSettings = (
  label: string,
  s: GeneratorSettings,
): string | null => {
  if (!/^\d{2}:\d{2}$/.test(s.startTime))
    return `${label}: choose a start time.`;
  if (!isWholeNumber(s.lessonMinutes, 1, 240))
    return `${label}: lesson length must be between 1 and 240 minutes.`;
  if (!isWholeNumber(s.lessonCount, 1, 24))
    return `${label}: number of lessons must be between 1 and 24.`;

  if (s.breakAfter !== "") {
    if (!isWholeNumber(Number(s.breakAfter), 1, s.lessonCount))
      return `${label}: the break must come after a lesson between 1 and ${s.lessonCount}.`;
    if (!isWholeNumber(s.breakMinutes, 1, 240))
      return `${label}: break length must be between 1 and 240 minutes.`;
  }

  const breakTotal = s.breakAfter !== "" ? s.breakMinutes : 0;
  const end =
    minutesAt(s.startTime) + s.lessonCount * s.lessonMinutes + breakTotal;
  if (end > MINUTES_PER_DAY)
    return `${label}: the day would run past midnight.`;

  return null;
};

const makePeriods = (settings: GeneratorSettings): GeneratedPeriod[] => {
  let cursor = minutesAt(settings.startTime);
  const result: GeneratedPeriod[] = [];
  const breakAfter =
    settings.breakAfter === "" ? null : Number(settings.breakAfter);

  for (let i = 1; i <= settings.lessonCount; i++) {
    const end = cursor + settings.lessonMinutes;
    result.push({
      name: `Period ${i}`,
      kind: "LESSON",
      startTime: timeAt(cursor),
      endTime: timeAt(end),
    });
    cursor = end;

    if (breakAfter === i) {
      const breakEnd = cursor + settings.breakMinutes;
      result.push({
        name: "Break",
        kind: "BREAK",
        startTime: timeAt(cursor),
        endTime: timeAt(breakEnd),
      });
      cursor = breakEnd;
    }
  }
  return result;
};

/** First generated period that collides with an existing active one, if any. */
const findOverlap = (candidates: GeneratedPeriod[], existing: IPeriod[]) => {
  for (const candidate of candidates) {
    const cStart = minutesAt(candidate.startTime);
    const cEnd = minutesAt(candidate.endTime);
    for (const current of existing) {
      if (!current.isActive) continue;
      if (
        cStart < minutesAt(current.endTime) &&
        minutesAt(current.startTime) < cEnd
      ) {
        return { candidate, current };
      }
    }
  }
  return null;
};

/* ------------------------------ summary card ------------------------------ */

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs text-on-surface-variant">{label}</dt>
    <dd className="num font-mono text-sm font-medium text-on-surface">
      {value}
    </dd>
  </div>
);

/** Totals worked out from the periods, not typed in. */
const PeriodSummaryCard = ({ periods }: { periods: IPeriod[] }) => {
  const active = sortPeriods(periods.filter((p) => p.isActive));

  const lessons = active.filter((p) => groupOf(p.kind) === "LESSON");
  const breaks = active.filter((p) => groupOf(p.kind) === "BREAK");
  const teachingMinutes = lessons.reduce((sum, p) => sum + durationOf(p), 0);

  const first = active[0];
  const last = active[active.length - 1];

  return (
    <div className="flex items-center gap-space-md rounded-card border border-border bg-surface p-space-md shadow-card">
      <div className="rounded-control bg-primary p-space-sm text-on-primary">
        <SquareLibrary size={24} strokeWidth={2} aria-hidden="true" />
      </div>
      <dl className="grid flex-1 grid-cols-2 gap-space-md sm:grid-cols-4">
        <Stat label="Lessons" value={String(lessons.length)} />
        <Stat label="Breaks" value={String(breaks.length)} />
        <Stat
          label="School day"
          value={first && last ? `${first.startTime} – ${last.endTime}` : "—"}
        />
        <Stat label="Teaching time" value={formatDuration(teachingMinutes)} />
      </dl>
    </div>
  );
};

/* --------------------------------- page ----------------------------------- */

const Period = () => {
  // Create / edit / delete
  const [openModal, setOpenModal] = useState(false);
  /** The period being edited. `null` means the modal is creating a new one. */
  const [editingPeriod, setEditingPeriod] = useState<IPeriod | null>(null);
  /** The period awaiting delete confirmation. `null` means no dialog. */
  const [pendingDelete, setPendingDelete] = useState<IPeriod | null>(null);

  // `null` until the user picks one. Then the first schedule is used.
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(
    null,
  );

  // Generator
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [weekdaySettings, setWeekdaySettings] = useState(DEFAULT_WEEKDAY);
  const [fridaySettings, setFridaySettings] = useState(DEFAULT_FRIDAY);
  const [generated, setGenerated] = useState<Record<string, GeneratedPeriod[]>>(
    {},
  );
  const [savingGenerated, setSavingGenerated] = useState(false);
  const [generatorError, setGeneratorError] = useState("");

  // Starts true so the page doesn't flash "No periods configured yet".
  const [loading, setLoading] = useState(true);

  const periods = usePeriodStore((s) => s.periods);
  const fetchPeriods = usePeriodStore((s) => s.getPeriods);
  const deletePeriod = usePeriodStore((s) => s.deletePeriod);
  const createManyPeriods = usePeriodStore((s) => s.createManyPeriods);
  const periodSchedules = usePeriodStore((s) => s.periodSchedules);
  const fetchPeriodSchedules = usePeriodStore((s) => s.getPeriodSchedules);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await Promise.all([fetchPeriods(), fetchPeriodSchedules()]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchPeriods, fetchPeriodSchedules]);

  /* ------------------------------ derived data ----------------------------- */

  // One chip per schedule found in the data.
  const scheduleOptions = useMemo(
    () => buildScheduleOptions(periods, SCHEDULE_NAMES),
    [periods],
  );

  // If nothing is picked yet, or the picked schedule is gone, use the first.
  const activeScheduleId = scheduleOptions.some(
    (option) => option.id === selectedScheduleId,
  )
    ? selectedScheduleId
    : (scheduleOptions[0]?.id ?? null);

  // A day follows one schedule, so only that schedule's periods are shown.
  const visiblePeriods = useMemo(
    () => periods.filter((p) => p.periodScheduleId === activeScheduleId),
    [periods, activeScheduleId],
  );

  const weekdaySchedule = useMemo(
    () => periodSchedules.find((s) => s.name === "WEEKDAY_SCHEDULE"),
    [periodSchedules],
  );
  const fridaySchedule = useMemo(
    () => periodSchedules.find((s) => s.name === "FRIDAY_SCHEDULE"),
    [periodSchedules],
  );

  /* ------------------------------- generator ------------------------------- */

  /** Returns true when previews were built, so the modal knows to advance. */
  const generatePeriods = (): boolean => {
    if (!weekdaySchedule || !fridaySchedule) {
      setGeneratorError(
        "Both weekday and Friday schedules must be configured first.",
      );
      return false;
    }

    const problem =
      validateSettings("Weekday", weekdaySettings) ??
      validateSettings("Friday", fridaySettings);
    if (problem) {
      setGeneratorError(problem);
      return false;
    }

    const weekday = makePeriods(weekdaySettings);
    const friday = makePeriods(fridaySettings);

    // Generated periods are added to existing ones, so they must not collide.
    const targets = [
      { label: "Weekday", schedule: weekdaySchedule, next: weekday },
      { label: "Friday", schedule: fridaySchedule, next: friday },
    ];
    for (const { label, schedule, next } of targets) {
      const existing = periods.filter(
        (p) => p.periodScheduleId === schedule.id,
      );
      const clash = findOverlap(next, existing);
      if (clash) {
        const { candidate, current } = clash;
        setGeneratorError(
          `${label}: ${candidate.name} (${candidate.startTime}–${candidate.endTime}) overlaps the existing "${current.name}" (${current.startTime}–${current.endTime}). Change the start time or remove that period first.`,
        );
        return false;
      }
    }

    setGenerated({
      [weekdaySchedule.id]: weekday,
      [fridaySchedule.id]: friday,
    });
    setGeneratorError("");
    return true;
  };

  const closeGenerator = () => {
    setGeneratorOpen(false);
    setGenerated({});
    setGeneratorError("");
  };

  const saveGeneratedPeriods = async () => {
    const targets = [weekdaySchedule, fridaySchedule].filter(
      (schedule): schedule is NonNullable<typeof schedule> =>
        Boolean(schedule && generated[schedule.id]),
    );
    if (targets.length === 0) return;

    setSavingGenerated(true);
    setGeneratorError("");
    try {
      for (const schedule of targets) {
        const existingCount = periods.filter(
          (p) => p.periodScheduleId === schedule.id,
        ).length;
        const payload = generated[schedule.id].map((period, index) => ({
          ...period,
          periodScheduleId: schedule.id,
          sequence: existingCount + index + 1,
          isActive: true,
        }));

        const response = await createManyPeriods(payload);
        if (!response.success) {
          setGeneratorError(
            response.message || "Could not save all periods. Try again.",
          );
          return;
        }

        // Drop what is already saved so a retry can't create duplicates.
        setGenerated((current) => {
          const next = { ...current };
          delete next[schedule.id];
          return next;
        });
      }
      closeGenerator();
    } finally {
      setSavingGenerated(false);
    }
  };

  /* ------------------------------ modal control ---------------------------- */

  const openCreate = () => {
    setEditingPeriod(null);
    setOpenModal(true);
  };

  const openEdit = (period: IPeriod) => {
    setEditingPeriod(period);
    setOpenModal(true);
  };

  const closeModal = () => {
    setOpenModal(false);
    setEditingPeriod(null);
  };

  /* ------------------------------- delete flow ----------------------------- */

  // Called from the edit modal's "Delete" button. Closes the edit modal first
  // so only the confirm dialog is on screen.
  const requestDelete = (period: IPeriod) => {
    closeModal();
    setPendingDelete(period);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    const res = await deletePeriod(pendingDelete.id);
    if (res.success) setPendingDelete(null);
  };

  /* --------------------------------- render -------------------------------- */

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-lg">
        <TitleCard
          title="Periods & Bell Schedule Configuration"
          description="Configure daily instructional timelines, period durations, morning recess, lunch breaks, and day-specific variations such as condensed Friday schedules for Senior & Junior divisions."
          actionLabel="Generate Periods"
          PrimaryIcon={WandSparkles}
          onButtonClick={() => setGeneratorOpen(true)}
          secondaryAction={{
            label: "Add Custom Period Slot",
            icon: <PlusCircle size={16} strokeWidth={2} />,
            to: openCreate,
          }}
        />

        {/* Only worth showing when there is more than one schedule to pick. */}
        {scheduleOptions.length > 1 && (
          <div
            role="group"
            aria-label="Filter by schedule"
            className="flex flex-wrap gap-space-sm rounded-card bg-surface-container p-space-xs"
          >
            {scheduleOptions.map((option) => {
              const isActive = activeScheduleId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedScheduleId(option.id)}
                  className={cx(
                    "flex items-center gap-space-sm rounded-control px-space-md py-space-xs text-left font-mono transition-colors motion-reduce:transition-none",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive
                      ? "bg-primary text-on-primary"
                      : "bg-surface text-on-surface hover:bg-surface-container-high",
                  )}
                >
                  <span className="text-xs font-medium">{option.label}</span>
                  <span
                    className={cx(
                      "text-[10px]",
                      isActive
                        ? "text-on-primary/80"
                        : "text-on-surface-variant",
                    )}
                  >
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div
            role="status"
            aria-busy="true"
            className="flex flex-col gap-space-md"
          >
            <div aria-hidden="true" className="skeleton h-20" />
            <div aria-hidden="true" className="skeleton h-64" />
            <span className="sr-only">Loading periods…</span>
          </div>
        ) : periods.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-space-md rounded-card border border-dashed border-border-strong p-space-xl text-center">
            <p className="text-sm text-on-surface-variant">
              No periods configured yet.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-space-sm">
              <button
                type="button"
                onClick={() => setGeneratorOpen(true)}
                className="inline-flex items-center gap-space-xs rounded-control bg-primary px-space-md py-space-sm text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
              >
                <WandSparkles size={16} aria-hidden="true" />
                Generate periods
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="rounded-control px-space-md py-space-sm text-sm font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
              >
                Add one manually
              </button>
            </div>
          </div>
        ) : (
          <>
            <PeriodSummaryCard periods={visiblePeriods} />
            <PeriodTimeline periods={visiblePeriods} onEdit={openEdit} />
          </>
        )}

        {generatorOpen && (
          <PeriodGeneratorModal
            weekdaySettings={weekdaySettings}
            fridaySettings={fridaySettings}
            setWeekdaySettings={setWeekdaySettings}
            setFridaySettings={setFridaySettings}
            weekdayPreview={
              weekdaySchedule ? generated[weekdaySchedule.id] : undefined
            }
            fridayPreview={
              fridaySchedule ? generated[fridaySchedule.id] : undefined
            }
            error={generatorError}
            saving={savingGenerated}
            onClose={closeGenerator}
            onPreview={generatePeriods}
            onSave={saveGeneratedPeriods}
          />
        )}

        {openModal && (
          <PeriodModal
            onClose={closeModal}
            period={editingPeriod ?? undefined}
            onDelete={
              editingPeriod ? () => requestDelete(editingPeriod) : undefined
            }
          />
        )}

        {pendingDelete && (
          <ConfirmModal
            title="Delete period?"
            message={`Delete "${pendingDelete.name}" (P${pendingDelete.sequence}, ${pendingDelete.startTime}–${pendingDelete.endTime})? This cannot be undone.`}
            confirmLabel="Delete"
            cancelLabel="Cancel"
            destructive
            onClose={() => setPendingDelete(null)}
            onConfirm={confirmDelete}
          />
        )}
      </section>
    </MainLayout>
  );
};

export default Period;
