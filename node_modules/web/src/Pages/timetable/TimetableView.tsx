import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import MainLayout from "../../layout/MainLayout.tsx";
import ClassArmSelect from "../../components/timetable/ClassArmSelect.tsx";
import ClassView from "../../components/timetable/ClassView.tsx";
import ViewToggle, {
  type EditorView,
} from "../../components/timetable/ViewToggle.tsx";
import MasterView from "../../components/timetable/master-view/MasterView.tsx";
import TimetableExportButton from "../../components/ui/buttons/TimetableExportButton.tsx";
import type { LessonData } from "../../components/timetable/class-view/LessonCell.tsx";
import { slotKey } from "../../components/timetable/class-view/scheduleUtils.ts";
import { useClassStore } from "../../store/class.store.ts";
import { usePeriodStore } from "../../store/period.store.ts";
import { useTimetableEntryStore } from "../../store/timetable-entry.ts";
import { useTimetableStore } from "../../store/timetable.store.ts";

const TimetableView = () => {
  const { id } = useParams<{ id: string }>();

  const currentTimetable = useTimetableStore((s) => s.currentTimetable);
  const timetableLoading = useTimetableStore((s) => s.loading);
  const timetableError = useTimetableStore((s) => s.error);
  const getTimetable = useTimetableStore((s) => s.getTimeTablebyId);

  const classArms = useClassStore((s) => s.classArms);
  const classLoading = useClassStore((s) => s.loading);
  const classError = useClassStore((s) => s.error);
  const getClassArms = useClassStore((s) => s.getClassArms);

  const entries = useTimetableEntryStore((s) => s.entries);
  const entriesLoading = useTimetableEntryStore((s) => s.isLoading);
  const entriesError = useTimetableEntryStore((s) => s.error);
  const fetchClassEntries = useTimetableEntryStore((s) => s.fetchClassEntries);
  const fetchEntries = useTimetableEntryStore((s) => s.fetchEntries);

  const periods = usePeriodStore((s) => s.periods);
  const periodsLoading = usePeriodStore((s) => s.loading);
  const getPeriods = usePeriodStore((s) => s.getPeriods);

  const [classArmId, setClassArmId] = useState("");
  const [view, setView] = useState<EditorView>("class");

  useEffect(() => {
    if (id) void getTimetable(id);
  }, [id, getTimetable]);

  useEffect(() => {
    if (classArms.length === 0) void getClassArms();
  }, [classArms.length, getClassArms]);

  useEffect(() => {
    if (periods.length === 0) void getPeriods();
  }, [periods.length, getPeriods]);

  const sortedClassArms = useMemo(
    () =>
      [...classArms].sort((a, b) =>
        `${a.className} ${a.name}`.localeCompare(
          `${b.className} ${b.name}`,
          undefined,
          {
            numeric: true,
            sensitivity: "base",
          },
        ),
      ),
    [classArms],
  );

  const classOptions = useMemo(
    () =>
      sortedClassArms.map((arm) => ({
        id: arm.id,
        label: `${arm.className} ${arm.name}`.trim(),
      })),
    [sortedClassArms],
  );

  const selectedClassArmId = classArmId || sortedClassArms[0]?.id || "";
  const selectedClass = classOptions.find(
    (option) => option.id === selectedClassArmId,
  );

  const loadEntries = useCallback(() => {
    if (!id) return;
    if (view === "master") {
      void fetchEntries(id);
    } else if (selectedClassArmId) {
      void fetchClassEntries(id, selectedClassArmId);
    }
  }, [id, view, selectedClassArmId, fetchEntries, fetchClassEntries]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const lessonEntries = useMemo<Record<string, LessonData>>(
    () =>
      Object.fromEntries(
        entries.map((entry) => {
          const { subject, teacher } = entry.assignment;
          return [
            slotKey(entry.dayOfWeek, entry.periodId),
            {
              id: entry.id,
              assignmentId: entry.assignmentId,
              teacherId: entry.teacherId,
              subject,
              teacher: {
                name: [teacher.title, teacher.firstName, teacher.lastName]
                  .filter(Boolean)
                  .join(" "),
                staffCode: null,
              },
            },
          ];
        }),
      ),
    [entries],
  );

  const loading =
    timetableLoading || classLoading || periodsLoading || entriesLoading;
  const error = timetableError || classError || entriesError;

  const retry = () => {
    if (id) void getTimetable(id);
    if (classArms.length === 0) void getClassArms();
    if (periods.length === 0) void getPeriods();
    loadEntries();
  };

  const renderContent = () => {
    if (error) {
      return (
        <div
          role="alert"
          className="flex items-center justify-between gap-space-md rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex cursor-pointer items-center gap-space-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      );
    }

    if (loading || classOptions.length === 0) {
      return (
        <div
          role="status"
          className="flex min-h-[28rem] items-center justify-center text-sm text-on-surface-variant"
        >
          {loading ? "Loading timetable…" : "No classes have been added yet."}
        </div>
      );
    }

    return view === "master" ? (
      <MasterView entries={entries} classes={classOptions} />
    ) : (
      <ClassView entries={lessonEntries} />
    );
  };

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-lg">
        <div className="flex flex-wrap items-start justify-between gap-space-md">
          <div>
            <h1 className="text-xl font-semibold text-on-surface">
              {currentTimetable?.name ?? "Timetable"}
            </h1>
            <p className="text-sm text-on-surface-variant">
              {view === "master"
                ? "Master view of all classes"
                : "View timetable by class"}
            </p>
          </div>
          <TimetableExportButton
            classes={classOptions}
            currentClassId={view === "class" ? selectedClassArmId : undefined}
          />
        </div>

        <div className="flex flex-wrap items-center gap-space-md rounded-md bg-surface-container p-space-sm">
          {view === "class" && (
            <>
              <ClassArmSelect
                arms={sortedClassArms}
                value={selectedClassArmId}
                onChange={setClassArmId}
              />
              {selectedClass && (
                <span className="text-sm text-on-surface-variant">
                  {selectedClass.label}
                </span>
              )}
            </>
          )}
          <div className="ml-auto">
            <ViewToggle value={view} onChange={setView} />
          </div>
        </div>

        {renderContent()}
      </section>
    </MainLayout>
  );
};

export default TimetableView;
