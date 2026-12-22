import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import MainLayout from "../../layout/MainLayout.tsx";
import { useSidebar } from "../../context/SidebarContext";
import { useTimetableEditor } from "../../hooks/useTimetableEditor";
import { useOfflineDraft } from "../../hooks/useOfflineDraft";
import AssignmentList from "../../components/timetable/AssignmentList.tsx";
import EditorToolbar from "../../components/timetable/EditorToolbar";
import MissingTimetable from "../../components/timetable/MissingTimetable";
import SelectedSubjectNote from "../../components/timetable/SelectedSubjectNote";
import SaveBar, { type SaveMode } from "../../components/timetable/SaveBar";
import type { SelectOption } from "../../components/timetable/SelectField";
import type { EditorView } from "../../components/timetable/ViewToggle";
import ClassView from "../../components/timetable/ClassView.tsx";
import type { LessonData } from "../../components/timetable/class-view/LessonCell.tsx";
import type { HighlightedSlot } from "../../components/timetable/class-view/highlight";
import { slotKey } from "../../components/timetable/class-view/scheduleUtils.ts";
import type { DayOfWeek } from "../../interface/schedule.interface.ts";
import type { IPeriod } from "../../interface/period.interface.ts";
import {
  type AddedEntry,
  type RemovedEntry,
  useEntriesEditor,
} from "../../components/timetable/useEntriesEditor.ts";
import type { ITimetableEntryCreateRequired } from "../../interface/timetable-entry.interface.ts";
import { useTimetableEntryStore } from "../../store/timetable-entry.ts";
import { usePeriodStore } from "../../store/period.store.ts";
import TimetableHighlightLegend from "../../components/timetable/TimetableHighlightLegend.tsx";
import { useNetworkStatus } from "../../hooks/useNetworkStatus.ts";
import { useTimetableClassEntries } from "../../hooks/useTimetableClassEntries.ts";
import { useTimetableLiveConflict } from "../../hooks/useTimetableLiveConflict.ts";
import { useTeacherAvailabilityStore } from "../../store/teacher-availability.store.ts";

const formatSaveError = (
  message: string,
  details: Record<string, unknown> | null | undefined,
  periods: IPeriod[],
) => {
  if (
    details?.dayOfWeek !== "MONDAY" &&
    details?.dayOfWeek !== "TUESDAY" &&
    details?.dayOfWeek !== "WEDNESDAY" &&
    details?.dayOfWeek !== "THURSDAY" &&
    details?.dayOfWeek !== "FRIDAY" &&
    details?.dayOfWeek !== "SATURDAY" &&
    details?.dayOfWeek !== "SUNDAY"
  ) {
    return message;
  }

  const period = periods.find((item) => item.id === details.periodId);
  const day = String(details.dayOfWeek).toLowerCase();
  const periodLabel = period
    ? `${period.name} (${period.startTime}-${period.endTime})`
    : `period ${String(details.periodId)}`;

  return `${message}: ${day}, ${periodLabel}.`;
};

/* ------------------------------ payload mappers ------------------------------ */

const toAddedPayload = (
  timetableId: string,
  added: AddedEntry[],
): ITimetableEntryCreateRequired[] =>
  added.map((e) => ({
    timetableId,
    dayOfWeek: e.dayOfWeek,
    periodId: e.periodId,
    assignmentId: e.assignmentId,
    teacherId: e.teacherId,
    classArmId: e.classArmId,
  }));

const toRemovedPayload = (
  removed: RemovedEntry[],
): Array<{
  dayOfWeek: DayOfWeek;
  periodId: string;
  classArmId: string;
}> =>
  removed.map((e) => ({
    dayOfWeek: e.dayOfWeek,
    periodId: e.periodId,
    classArmId: e.classArmId,
  }));

/* --------------------------------- editor ------------------------------------ */

const EditorContent = () => {
  const { forceCollapsed } = useSidebar();
  const { id } = useParams<{ id: string }>();

  const [view, setView] = useState<EditorView>("class");
  const [saving, setSaving] = useState<SaveMode | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [highlightedSlots, setHighlightedSlots] = useState<HighlightedSlot[]>(
    [],
  );
  const editor = useTimetableEditor(id);
  const tracker = useEntriesEditor(editor.classArmId);
  const offline = useOfflineDraft(id);
  const network = useNetworkStatus();
  const attemptedDraftAt = useRef<number | null>(null);

  const saveEntries = useTimetableEntryStore((s) => s.saveEntries);
  const serverEntries = useTimetableEntryStore((s) => s.entries);
  const fetchEntries = useTimetableEntryStore((s) => s.fetchEntries);
  const getAvailabilities = useTeacherAvailabilityStore(
    (s) => s.getAvailabilities,
  );
  const availabilityByTeacherId = useTeacherAvailabilityStore(
    (s) => s.availabilityByTeacherId,
  );
  const availabilityLoadingByTeacherId = useTeacherAvailabilityStore(
    (s) => s.availabilityLoadingByTeacherId,
  );
  const availabilityErrorByTeacherId = useTeacherAvailabilityStore(
    (s) => s.availabilityErrorByTeacherId,
  );
  const periods = usePeriodStore((s) => s.periods);
  const fetchClassEntries = useTimetableEntryStore((s) => s.fetchClassEntries);

  const pickedTeacher = editor.picked?.subject.assignments[0]?.teacher;

  useEffect(() => {
    if (!pickedTeacher?.id) return;
    void getAvailabilities(pickedTeacher.id);
  }, [pickedTeacher?.id, getAvailabilities]);

  useEffect(() => {
    if (!pickedTeacher?.id) return;
    if (availabilityLoadingByTeacherId[pickedTeacher.id]) {
      queueMicrotask(() =>
        setNotice({ type: "error", text: "Loading teacher availability…" }),
      );
    } else if (availabilityErrorByTeacherId[pickedTeacher.id]) {
      queueMicrotask(() =>
        setNotice({
          type: "error",
          text: availabilityErrorByTeacherId[pickedTeacher.id]!,
        }),
      );
    } else {
      queueMicrotask(() =>
        setNotice((current) =>
          current?.text === "Loading teacher availability…" ||
          current?.text === availabilityErrorByTeacherId[pickedTeacher.id]
            ? null
            : current,
        ),
      );
    }
  }, [
    pickedTeacher?.id,
    availabilityLoadingByTeacherId,
    availabilityErrorByTeacherId,
  ]);

  /* ------------------------------ effects ------------------------------ */
  useEffect(() => {
    forceCollapsed(true);
    return () => forceCollapsed(false);
  }, [forceCollapsed]);

  // Highlights belong to the current class/stage/level selection.
  useEffect(() => {
    queueMicrotask(() => setHighlightedSlots([]));
  }, [editor.classArmId, editor.classStage, editor.classLevelId]);

  const { isLoading: loadingEntries } = useTimetableClassEntries({
    timetableId: id,
    classArmId: editor.classArmId,
    fetchEntries: fetchClassEntries,
    hydrate: tracker.hydrate,
    restore: tracker.restore,
    offlineDraft: offline.draft,
  });
  const { checkSlot } = useTimetableLiveConflict(serverEntries);

  useEffect(() => {
    if (id) void fetchEntries(id);
  }, [id, fetchEntries]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!tracker.isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [tracker.isDirty]);

  // Clear the status message as soon as the user edits again.
  useEffect(() => {
    if (tracker.isDirty) queueMicrotask(() => setNotice(null));
  }, [tracker.changes.total, tracker.isDirty]);

  /* ---------------------------- toolbar options ------------------------ */
  const classArmOptions = useMemo<SelectOption[]>(
    () =>
      editor.sortedClassArms.map((arm) => ({
        value: arm.id,
        label: [arm.className, arm.name].filter(Boolean).join(" "),
      })),
    [editor.sortedClassArms],
  );

  const stageOptions = useMemo<SelectOption[]>(
    () => editor.sortedStages.map((s) => ({ value: s, label: s })),
    [editor.sortedStages],
  );

  const levelOptions = useMemo<SelectOption[]>(
    () => editor.levelsForStage.map((l) => ({ value: l.id, label: l.name })),
    [editor.levelsForStage],
  );

  /* ------------------------------ handlers ----------------------------- */
  const handleEmptyClick = async (day: DayOfWeek, period: IPeriod) => {
    setHighlightedSlots([]);
    const picked = editor.picked;
    const teacher = picked?.subject.assignments[0]?.teacher;
    if (!picked || !teacher) return;

    const availabilityForTeacher = availabilityByTeacherId[teacher.id] ?? [];
    const availabilityLoading =
      availabilityLoadingByTeacherId[teacher.id] === true;
    const availabilityError = availabilityErrorByTeacherId[teacher.id];
    if (availabilityLoading) {
      setNotice({
        type: "error",
        text: "Loading teacher availability…",
      });
      return;
    }
    if (availabilityError) {
      void getAvailabilities(teacher.id);
      setNotice({
        type: "error",
        text: `${availabilityError} Retrying teacher availability…`,
      });
      return;
    }

    const unavailable = availabilityForTeacher.find(
      (item) =>
        item.dayOfWeek === day &&
        item.periodId === period.id &&
        item.status === "UNAVAILABLE",
    );
    if (unavailable) {
      const reason = unavailable.reason
        ? `: ${unavailable.reason}`
        : " during this period.";
      const message = `Teacher is unavailable${reason}`;
      setHighlightedSlots([
        {
          type: "ERROR",
          dayOfWeek: day,
          periodId: period.id,
          message,
        },
      ]);
      setNotice({ type: "error", text: message });
      return;
    }

    const conflict = checkSlot({
      classArmId: editor.classArmId,
      teacherId: teacher.id,
      assignmentId: picked.assignment.id,
      dayOfWeek: day,
      periodId: period.id,
      localEntries: tracker.diff.added,
    });
    if (conflict) {
      setHighlightedSlots([conflict]);
      setNotice({ type: "error", text: conflict.message });
      return;
    }

    tracker.setEntry(slotKey(day, period.id), {
      id: crypto.randomUUID(),
      assignmentId: picked.assignment.id,
      teacherId: teacher.id,
      subject: { name: picked.subject.name, code: picked.subject.code },
      teacher: {
        name: [teacher.title, teacher.firstName, teacher.lastName]
          .filter(Boolean)
          .join(" "),
        staffCode: teacher.staffCode,
      },
    });
  };

  const handleEntryClick = (entry: LessonData) => {
    setHighlightedSlots([]);
    tracker.removeEntryById(entry.id);
  };

  const handleSave = useCallback(
    async (mode: SaveMode) => {
      if (!id || saving || !tracker.isDirty) return;

      // Offline: keep a local copy. Nothing is marked as saved on the server.
      if (mode === "offline") {
        const ok = offline.save(tracker.allEntries);
        setNotice(
          ok
            ? {
                type: "success",
                text: "Stored offline. Save again once you're online.",
              }
            : {
                type: "error",
                text: "Couldn't store offline (browser storage is full or blocked).",
              },
        );
        return;
      }

      // Snapshot now so edits made during the save aren't marked as saved.
      const snapshot = tracker.allEntries;
      const added = toAddedPayload(id, tracker.diff.added);
      const removed = toRemovedPayload(tracker.diff.removed);

      setSaving(mode);
      setNotice(null);

      try {
        const res = await saveEntries(
          {
            timetableId: id,
            added,
            removed,
          },
          mode,
        );
        if (res.success) {
          const issues = res.data?.issues ?? [];
          const issueKeys = new Set(
            issues.map(
              (issue) =>
                `${issue.classArmId}:${issue.dayOfWeek}:${issue.periodId}`,
            ),
          );
          const addedKeys = new Set(
            added.map(
              (entry) =>
                `${entry.classArmId}:${entry.dayOfWeek}:${entry.periodId}`,
            ),
          );
          const committedSnapshot = Object.fromEntries(
            Object.entries(snapshot).map(([classArmId, entries]) => [
              classArmId,
              Object.fromEntries(
                Object.entries(entries).filter(([key]) => {
                  const [dayOfWeek, periodId] = key.split(":");
                  const slot = `${classArmId}:${dayOfWeek}:${periodId}`;
                  return !(issueKeys.has(slot) && addedKeys.has(slot));
                }),
              ),
            ]),
          );
          setHighlightedSlots(
            issues
              .filter((issue) => issue.classArmId === editor.classArmId)
              .map(({ dayOfWeek, periodId, type, message }) => ({
                dayOfWeek,
                periodId,
                type,
                message,
              })),
          );
          tracker.commit(committedSnapshot);
          if (issues.length === 0) offline.clear();
          setNotice(
            issues.length > 0
              ? {
                  type: "error",
                  text: `Saved with ${issues.length} issue${issues.length === 1 ? "" : "s"}.`,
                }
              : {
                  type: "success",
                  text: mode === "draft" ? "Draft saved." : "Timetable saved.",
                },
          );
        } else {
          const details = res.details;
          if (
            details?.dayOfWeek &&
            typeof details.dayOfWeek === "string" &&
            typeof details.periodId === "string"
          ) {
            setHighlightedSlots([
              {
                dayOfWeek: details.dayOfWeek as DayOfWeek,
                periodId: details.periodId,
                type: details.type === "CONFLICT" ? "CONFLICT" : "ERROR",
                message: formatSaveError("Could not save", details, periods),
              },
            ]);
          }
          setNotice({
            type: "error",
            text: formatSaveError(
              res.message ?? "Could not save. Your changes are still here.",
              res.details,
              periods,
            ),
          });
        }
      } catch {
        setNotice({
          type: "error",
          text: "Could not save. Your changes are still here.",
        });
      } finally {
        setSaving(null);
      }
    },
    [editor.classArmId, id, offline, periods, saveEntries, saving, tracker],
  );

  // A draft is restored after the server baseline loads, then synced once
  // when the connection is available. Failed syncs stay available for retry.
  useEffect(() => {
    if (
      network === "offline" ||
      !offline.draft ||
      !tracker.isDirty ||
      saving ||
      attemptedDraftAt.current === offline.savedAt
    ) {
      return;
    }

    attemptedDraftAt.current = offline.savedAt;
    void handleSave("save");
  }, [
    network,
    offline.draft,
    offline.savedAt,
    tracker.isDirty,
    saving,
    handleSave,
  ]);

  const handleDiscard = () => {
    if (window.confirm("Discard all unsaved changes?")) {
      tracker.discard();
      offline.clear();
      setNotice(null);
    }
  };

  // No id in the URL → nothing to edit.
  if (!id) return <MissingTimetable />;

  const hasClassSelected = Boolean(editor.classArmId);

  return (
    <section className="relative flex flex-col gap-space-md">
      <EditorToolbar
        view={view}
        onViewChange={setView}
        classArmOptions={classArmOptions}
        classArmId={editor.classArmId}
        onClassArmChange={editor.changeClassArm}
        stageOptions={stageOptions}
        classStageId={editor.classStage}
        onStageChange={(value) => {
          if (value === "" || value === "JSS" || value === "SS") {
            editor.changeClassStage(value);
          }
        }}
        levelOptions={levelOptions}
        classLevelId={editor.classLevelId}
        onLevelChange={editor.changeClassLevel}
      />

      {/* Show the rest of the editor only when a class is selected. */}
      {!hasClassSelected ? (
        <div className="flex min-h-[28rem] flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 text-center">
          <p className="text-lg font-medium text-gray-700">No class selected</p>
          <p className="text-sm text-gray-500">
            Select a class above to load its timetable.
          </p>
        </div>
      ) : loadingEntries ? (
        <div className="flex min-h-[28rem] flex-1 flex-col items-center justify-center gap-3">
          <span
            className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"
            aria-hidden="true"
          />
          <p className="text-sm text-gray-500">Loading timetable…</p>
        </div>
      ) : (
        <>
          <TimetableHighlightLegend />

          <SaveBar
            changes={tracker.changes}
            saving={saving}
            notice={notice}
            offlineSavedAt={offline.savedAt}
            onSave={handleSave}
            onDiscard={handleDiscard}
          />

          {view === "class" && (
            <>
              {editor.picked && (
                <SelectedSubjectNote name={editor.picked.subject.name} />
              )}

              <div className="relative min-h-[28rem] flex-1">
                <ClassView
                  entries={tracker.entries}
                  highlightedSlots={highlightedSlots}
                  onEmptyClick={editor.picked ? handleEmptyClick : undefined}
                  onEntryClick={handleEntryClick}
                />

                {editor.selectedArm && (
                  <div className="absolute right-4 top-4 z-20">
                    <AssignmentList
                      data={editor.assignments}
                      loading={editor.assignmentsLoading}
                      onSelect={editor.pickSubject}
                      onDeselect={editor.clearPick}
                      selectedId={editor.picked?.subject.id ?? null}
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {view === "master" && (
            <>
              {/* TODO: <MasterGrid stage={editor.classStage} levelId={editor.classLevelId} /> */}
            </>
          )}
        </>
      )}
    </section>
  );
};

const TimetableEditor = () => (
  <MainLayout>
    <EditorContent />
  </MainLayout>
);

export default TimetableEditor;
