import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import LoadElement from "../../components/Loader/LoadElement";
import { useClassStore } from "../../store/class.store";
import ConfirmModal from "../../components/modal/ConfirmModal";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useAssignmentStore } from "../../store/assignment.store";
import BulkAssignmentGrid, {
  type AssignmentRemoval,
} from "../../components/card/BulkAssignmentGrid";
import type { SubjectWithTeachers } from "../../interface/Teaching-assignment.interface";

/** What the confirm modal is asking about. Null = closed. */
type ConfirmState = {
  removals: AssignmentRemoval[];
} | null;

type InitialLoadKey = "classLevels" | "classArms" | "sessions";

const EMPTY_BOX =
  "rounded-sm border border-dashed border-outline-variant p-space-xl text-center text-sm text-on-surface-variant";

const SELECT_CLASS =
  "w-full rounded-sm border border-(--input-border) bg-(--input-bg) px-space-md py-space-sm text-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const AssignTeachers = () => {
  /* -------------------------------- stores -------------------------------- */
  const fetchedClassLevel = useClassStore((s) => s.classes);
  const classArms = useClassStore((s) => s.classArms);
  const getClassLevels = useClassStore((s) => s.getClassLevels);
  const getClassArms = useClassStore((s) => s.getClassArms);

  const sessions = useAcademicSessionStore((s) => s.sessions);
  const getAcademicSessions = useAcademicSessionStore((s) => s.getSessions);

  const teachingAssignments = useAssignmentStore((s) => s.teachingAssignments);
  const getTeachingAssignments = useAssignmentStore(
    (s) => s.getTeachingAssignments,
  );
  const removeTeachingAssignmentsBulk = useAssignmentStore(
    (s) => s.removeTeachingAssignmentsBulk,
  );
  const resetErrorState = useAssignmentStore((s) => s.resetErrorState);
  const assignmentsLoading = useAssignmentStore((s) => s.isLoading);
  const assignmentsError = useAssignmentStore((s) => s.error);

  /* -------------------------------- local UI ------------------------------ */
  const [selectedClassArm, setSelectedClassArm] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [isRemovingAssignment, setIsRemovingAssignment] = useState(false);
  const [removalFailures, setRemovalFailures] = useState<
    Array<{ subjectName: string; message: string }>
  >([]);

  /**
   * The "session:arm" key whose request has finished (success OR failure).
   * Loading is derived from this, so a failed or mismatched response can
   * never leave the spinner running forever.
   */
  const [fetchedKey, setFetchedKey] = useState<string | null>(null);

  /* ------------------------------ initial load ---------------------------- */
  const [classArmsLoaded, setClassArmsLoaded] = useState(classArms.length > 0);

  const fetchedRef = useRef({
    classLevels: fetchedClassLevel,
    classArms,
    sessions,
  });

  useEffect(() => {
    fetchedRef.current = {
      classLevels: fetchedClassLevel,
      classArms,
      sessions,
    };
    let cancelled = false;
    const run = async (
      key: InitialLoadKey,
      isLoaded: () => boolean,
      fetch: () => Promise<unknown>,
    ) => {
      if (isLoaded()) {
        if (key === "classArms" && !cancelled) setClassArmsLoaded(true);
        return;
      }
      try {
        await fetch();
      } finally {
        if (key === "classArms" && !cancelled) setClassArmsLoaded(true);
      }
    };
    run(
      "sessions",
      () => fetchedRef.current.sessions.length > 0,
      getAcademicSessions,
    );
    run(
      "classLevels",
      () => fetchedRef.current.classLevels.length > 0,
      getClassLevels,
    );
    run(
      "classArms",
      () => fetchedRef.current.classArms.length > 0,
      getClassArms,
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ----------------------------- derived data ----------------------------- */
  const levelById = useMemo(() => {
    const map = new Map<string, (typeof fetchedClassLevel)[number]>();
    fetchedClassLevel.forEach((l) => map.set(l.id, l));
    return map;
  }, [fetchedClassLevel]);

  const sortedArms = useMemo(
    () =>
      [...classArms].sort((a, b) => {
        const la = levelById.get(a.classLevelId)?.name ?? "";
        const lb = levelById.get(b.classLevelId)?.name ?? "";
        return la.localeCompare(lb) || a.name.localeCompare(b.name);
      }),
    [classArms, levelById],
  );

  const selectedArm = useMemo(
    () => sortedArms.find((a) => a.id === selectedClassArm) ?? null,
    [sortedArms, selectedClassArm],
  );

  const hasSelection = !!selectedClassArm && !!selectedSession;
  const currentKey = hasSelection
    ? `${selectedSession}:${selectedClassArm}`
    : null;

  /* -------------------------- assignment fetching ------------------------- */
  const fetchAssignments = async () => {
    if (!currentKey || !selectedArm || !selectedSession || !selectedClassArm) {
      return;
    }
    const key = currentKey;
    try {
      await getTeachingAssignments({
        sessionId: selectedSession,
        classLevelId: selectedArm.classLevelId,
        classArmId: selectedClassArm,
      });
    } catch {
      // The store records the error; we only need to know the request settled.
    } finally {
      // Safe even if the selection changed meanwhile: a stale key simply
      // won't equal the current key, so loading stays true for the new one.
      setFetchedKey(key);
    }
  };

  useEffect(() => {
    fetchAssignments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentKey, selectedArm?.classLevelId]);

  /* -------------------- clear stale error when selection changes ----------- */
  useEffect(() => {
    // Changing selection means the old error no longer applies.
    if (assignmentsError) resetErrorState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassArm, selectedSession]);

  /* ------------------------- assignments → subjects ----------------------- */
  // Compare as strings so a number/string mismatch can't hide valid data.
  const freshAssignments =
    teachingAssignments &&
    selectedClassArm &&
    String(teachingAssignments.classArm?.id) === String(selectedClassArm)
      ? teachingAssignments
      : null;

  const subjects: SubjectWithTeachers[] = freshAssignments?.subjects ?? [];

  /* ------------------------------ UI states ------------------------------- */
  const initialLoading = !classArmsLoaded;
  const initialStates = [
    { message: "Loading class arms...", loading: initialLoading },
  ];

  // Loading means "the request for THIS selection hasn't settled yet", or a
  // request is running and there is nothing to show yet. A background refetch
  // of data we already have (e.g. after saving) must NOT replace the grid with
  // a spinner, or the bulk grid would unmount and lose unsaved rows.
  // Missing data after the request settles is an error/empty state, not loading.
  const gridLoading =
    hasSelection &&
    (fetchedKey !== currentKey || (assignmentsLoading && !freshAssignments));

  /* ------------------------------ handlers -------------------------------- */
  const handleRetry = () => {
    resetErrorState();
    fetchAssignments();
  };

  const handleConfirmRemove = async () => {
    if (!confirmState) return;
    setIsRemovingAssignment(true);
    try {
      const result = await removeTeachingAssignmentsBulk(
        confirmState.removals.map(({ assignment }) => assignment.id),
      );
      if (!result.success || !result.data) {
        toast.error(result.message);
        return;
      }

      if (result.data.failed.length > 0) toast.error(result.message);
      else toast.success(result.message);

      setRemovalFailures(
        result.data.failed.map((failure) => ({
          subjectName:
            confirmState.removals.find(
              ({ assignment }) => assignment.id === failure.id,
            )?.subject.name ?? "Assignment",
          message: failure.message,
        })),
      );
      setConfirmState(null);
      await fetchAssignments();
    } finally {
      setIsRemovingAssignment(false);
    }
  };

  /* ------------------------------ grid content ---------------------------- */
  const renderGrid = () => {
    if (!hasSelection) {
      return sortedArms.length > 0 ? (
        <p role="status" className={EMPTY_BOX}>
          Pick a class arm and an academic session to manage assignments.
        </p>
      ) : null;
    }

    if (gridLoading) {
      return (
        <div className="flex items-center justify-center p-6">
          <LoadElement
            states={[{ message: "Loading assignments...", loading: true }]}
          />
        </div>
      );
    }

    if (assignmentsError) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-space-md rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
        >
          <p>{assignmentsError}</p>
          <div className="flex gap-space-sm">
            <button
              type="button"
              onClick={handleRetry}
              className="cursor-pointer rounded-sm px-space-sm py-space-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={resetErrorState}
              className="cursor-pointer rounded-sm px-space-sm py-space-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Dismiss
            </button>
          </div>
        </div>
      );
    }

    if (!freshAssignments) {
      return (
        <p role="status" className={EMPTY_BOX}>
          Couldn&apos;t load assignments for this selection.{" "}
          <button
            type="button"
            onClick={handleRetry}
            className="cursor-pointer rounded-sm font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Retry
          </button>
        </p>
      );
    }

    if (subjects.length === 0) {
      return (
        <p role="status" className={EMPTY_BOX}>
          No subjects are attached to this class arm yet. Add subjects to the
          class level first.
        </p>
      );
    }

    return (
      <BulkAssignmentGrid
        // Remount (and reset the draft) when the arm or session changes.
        key={currentKey}
        subjects={subjects}
        sessionId={selectedSession ?? ""}
        classArmId={selectedClassArm ?? ""}
        onSaved={fetchAssignments}
        onRemove={(subject, assignment) => {
          setRemovalFailures([]);
          setConfirmState({ removals: [{ subject, assignment }] });
        }}
        onRemoveMany={(removals) => {
          setRemovalFailures([]);
          setConfirmState({ removals });
        }}
      />
    );
  };

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-md">
        {initialLoading ? (
          <div className="flex items-center justify-center p-4">
            <LoadElement states={initialStates} />
          </div>
        ) : (
          <>
            <TitleCard
              showActionButton={false}
              secondaryAction={null}
              title="Assign Teachers"
              description="Assign teachers to subjects offered by each class arm"
            />

            {sortedArms.length === 0 ? (
              <p role="status" className={EMPTY_BOX}>
                No class arms are available yet. Create a class arm first.
              </p>
            ) : (
              <div className="flex flex-wrap gap-space-md">
                {/* Class arm */}
                <div className="flex flex-col gap-space-xs sm:w-80">
                  <label
                    htmlFor="class-arm-select"
                    className="text-sm font-medium text-on-surface"
                  >
                    Class arm
                  </label>
                  <select
                    id="class-arm-select"
                    value={selectedClassArm ?? ""}
                    onChange={(e) => {
                      setSelectedClassArm(e.target.value || null);
                      setConfirmState(null);
                      setRemovalFailures([]);
                    }}
                    className={SELECT_CLASS}
                  >
                    <option value="" disabled>
                      Select a class arm…
                    </option>
                    {sortedArms.map((arm) => {
                      const levelName = levelById.get(arm.classLevelId)?.name;
                      return (
                        <option key={arm.id} value={arm.id}>
                          {levelName ? `${levelName} ${arm.name}` : arm.name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Session */}
                <div className="flex flex-col gap-space-xs sm:w-80">
                  <label
                    htmlFor="academic-session-select"
                    className="text-sm font-medium text-on-surface"
                  >
                    Academic session
                  </label>
                  <select
                    id="academic-session-select"
                    value={selectedSession ?? ""}
                    onChange={(e) => {
                      setSelectedSession(e.target.value || null);
                      setConfirmState(null);
                      setRemovalFailures([]);
                    }}
                    className={SELECT_CLASS}
                  >
                    <option value="" disabled>
                      Select academic session
                    </option>
                    {sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Grid */}
            {renderGrid()}
            {removalFailures.length > 0 && (
              <div
                role="alert"
                className="rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
              >
                <p className="font-medium">
                  Some assignments could not be removed:
                </p>
                <ul className="mt-space-xs list-inside list-disc">
                  {removalFailures.map((failure, index) => (
                    <li key={`${failure.subjectName}-${index}`}>
                      {failure.subjectName}: {failure.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* Remove confirmation */}
        {confirmState && (
          <ConfirmModal
            title={
              confirmState.removals.length === 1
                ? "Remove teacher?"
                : "Remove selected teachers?"
            }
            message={
              confirmState.removals.length === 1
                ? `Unassign ${confirmState.removals[0]?.assignment.teacher.firstName} ${confirmState.removals[0]?.assignment.teacher.lastName} from ${confirmState.removals[0]?.subject.name}?`
                : `Unassign ${confirmState.removals.length} teachers from their selected subjects?`
            }
            confirmLabel={
              isRemovingAssignment
                ? "Removing…"
                : `Remove ${confirmState.removals.length}`
            }
            cancelLabel="Cancel"
            destructive={true}
            isProcessing={isRemovingAssignment}
            onClose={() => {
              if (!isRemovingAssignment) {
                setConfirmState(null);
                resetErrorState();
              }
            }}
            onConfirm={handleConfirmRemove}
          />
        )}
      </section>
    </MainLayout>
  );
};

export default AssignTeachers;
