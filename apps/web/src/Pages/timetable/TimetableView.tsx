import { Download, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useParams } from "react-router-dom";
import MainLayout from "../../layout/MainLayout.tsx";
import ClassArmSelect from "../../components/timetable/ClassArmSelect.tsx";
import ClassView from "../../components/timetable/ClassView.tsx";
import ViewToggle, {
  type EditorView,
} from "../../components/timetable/ViewToggle.tsx";
import type { LessonData } from "../../components/timetable/class-view/LessonCell.tsx";
import { useClassStore } from "../../store/class.store.ts";
import { useTimetableEntryStore } from "../../store/timetable-entry.ts";
import { useTimetableStore } from "../../store/timetable.store.ts";
import { usePeriodStore } from "../../store/period.store.ts";
import { slotKey } from "../../components/timetable/class-view/scheduleUtils.ts";

const TimetableView = () => {
  const { id } = useParams<{ id: string }>();
  const currentTimetable = useTimetableStore((state) => state.currentTimetable);
  const timetableLoading = useTimetableStore((state) => state.loading);
  const timetableError = useTimetableStore((state) => state.error);
  const getTimetable = useTimetableStore((state) => state.getTimeTablebyId);

  const classArms = useClassStore((state) => state.classArms);
  const classLoading = useClassStore((state) => state.loading);
  const classError = useClassStore((state) => state.error);
  const getClassArms = useClassStore((state) => state.getClassArms);

  const entries = useTimetableEntryStore((state) => state.entries);
  const entriesLoading = useTimetableEntryStore((state) => state.isLoading);
  const entriesError = useTimetableEntryStore((state) => state.error);
  const fetchClassEntries = useTimetableEntryStore(
    (state) => state.fetchClassEntries,
  );
  const periods = usePeriodStore((state) => state.periods);
  const periodsLoading = usePeriodStore((state) => state.loading);
  const getPeriods = usePeriodStore((state) => state.getPeriods);

  const [classArmId, setClassArmId] = useState("");
  const [view, setView] = useState<EditorView>("class");

  useEffect(() => {
    if (id) void getTimetable(id);
    if (classArms.length === 0) void getClassArms();
  }, [id, getTimetable, getClassArms, classArms.length]);

  useEffect(() => {
    if (periods.length === 0) void getPeriods();
  }, [getPeriods, periods.length]);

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

  const selectedClassArmId = classArmId || sortedClassArms[0]?.id || "";

  useEffect(() => {
    if (id && selectedClassArmId) {
      void fetchClassEntries(id, selectedClassArmId);
    }
  }, [id, selectedClassArmId, fetchClassEntries]);

  const selectedClass = sortedClassArms.find(
    (arm) => arm.id === selectedClassArmId,
  );
  const lessonEntries = useMemo<Record<string, LessonData>>(
    () =>
      Object.fromEntries(
        entries.map((entry) => [
          slotKey(entry.dayOfWeek, entry.periodId),
          {
            id: entry.id,
            assignmentId: entry.assignmentId,
            teacherId: entry.teacherId,
            subject: entry.assignment.subject,
            teacher: {
              name: [
                entry.assignment.teacher.title,
                entry.assignment.teacher.firstName,
                entry.assignment.teacher.lastName,
              ]
                .filter(Boolean)
                .join(" "),
              staffCode: null,
            },
          },
        ]),
      ),
    [entries],
  );

  const loading =
    timetableLoading || classLoading || periodsLoading || entriesLoading;
  const error = timetableError || classError || entriesError;

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-lg">
        <div className="flex flex-wrap items-start justify-between gap-space-md">
          <div>
            <h1 className="text-xl font-semibold text-on-surface">
              {currentTimetable?.name ?? "Timetable"}
            </h1>
            <p className="text-sm text-on-surface-variant">
              View timetable by class
            </p>
          </div>
          <button
            type="button"
            onClick={() => toast("Export is not implemented yet.")}
            className="inline-flex h-9 cursor-pointer items-center gap-space-xs rounded-sm border border-outline-variant px-space-md text-sm font-medium text-on-surface transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download size={16} aria-hidden="true" />
            Export
          </button>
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
                  {[selectedClass.className, selectedClass.name]
                    .filter(Boolean)
                    .join(" ")}
                </span>
              )}
            </>
          )}
          <div className="ml-auto">
            <ViewToggle value={view} onChange={setView} />
          </div>
        </div>

        {error ? (
          <div className="flex items-center justify-between gap-space-md rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => {
                if (id && selectedClassArmId) {
                  void fetchClassEntries(id, selectedClassArmId);
                }
              }}
              className="inline-flex cursor-pointer items-center gap-space-xs font-medium hover:underline"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : view === "master" ? (
          <div className="flex min-h-[28rem] items-center justify-center rounded-md border border-dashed border-outline-variant p-space-xl text-center">
            <p className="text-sm text-on-surface-variant">
              Master view is not implemented yet.
            </p>
          </div>
        ) : loading || !selectedClass ? (
          <div className="flex min-h-[28rem] items-center justify-center">
            <span className="text-sm text-on-surface-variant">
              Loading timetable…
            </span>
          </div>
        ) : (
          <ClassView entries={lessonEntries} />
        )}
      </section>
    </MainLayout>
  );
};

export default TimetableView;
