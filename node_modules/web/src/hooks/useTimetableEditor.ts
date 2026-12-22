import { useCallback, useEffect, useMemo, useState } from "react";
import { useAssignmentStore } from "../store/assignment.store";
import { useClassStore } from "../store/class.store";
import { useTimetableStore } from "../store/timetable.store";
import type {
  SubjectWithTeachers,
  TeachingAssignmentSummary,
} from "../interface/Teaching-assignment.interface";
import type { ClassStage } from "../interface/class.interface";

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

const STAGES: ClassStage[] = ["JSS", "SS"];

export const useTimetableEditor = (timetableId?: string) => {
  const [classArmId, setClassArmId] = useState("");
  const [classStage, setClassStage] = useState<ClassStage | "">("");
  const [classLevelId, setClassLevelId] = useState("");
  const [picked, setPicked] = useState<{
    subject: SubjectWithTeachers;
    assignment: TeachingAssignmentSummary;
  } | null>(null);

  const teachingAssignments = useAssignmentStore((s) => s.teachingAssignments);
  const fetchAssignments = useAssignmentStore((s) => s.getTeachingAssignments);
  const assignmentsLoading = useAssignmentStore((s) => s.isLoading);

  const currentTimetable = useTimetableStore((s) => s.currentTimetable);
  const getTimeTableById = useTimetableStore((s) => s.getTimeTablebyId);

  const classArms = useClassStore((s) => s.classArms);
  const getClassArms = useClassStore((s) => s.getClassArms);

  const classLevels = useClassStore((s) => s.classes);
  const getClassLevels = useClassStore((s) => s.getClassLevels);

  /* ---------------------------- bootstrap ---------------------------- */
  useEffect(() => {
    if (classArms.length === 0) getClassArms();
    if (classLevels.length === 0) getClassLevels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!timetableId) return;
    getTimeTableById(timetableId);
  }, [timetableId, getTimeTableById]);

  /* ----------------------------- options ------------------------------ */
  const sortedClassArms = useMemo(
    () =>
      [...classArms].sort(
        (a, b) =>
          collator.compare(a.className ?? "", b.className ?? "") ||
          collator.compare(a.name ?? "", b.name ?? ""),
      ),
    [classArms],
  );

  const sortedStages = useMemo(
    () => [...STAGES].sort((a, b) => collator.compare(a, b)),
    [],
  );

  const levelsForStage = useMemo(
    () =>
      [...classLevels]
        .filter((l) => !classStage || l.stage === classStage)
        .sort((a, b) => collator.compare(a.name, b.name)),
    [classLevels, classStage],
  );

  const selectedArm = useMemo(
    () => sortedClassArms.find((a) => a.id === classArmId) ?? null,
    [sortedClassArms, classArmId],
  );

  /* ---------------------- fetch teaching assignments ------------------ */
  useEffect(() => {
    if (!currentTimetable || !selectedArm) return;
    if (!currentTimetable.sessionId) return;

    fetchAssignments({
      sessionId: currentTimetable.sessionId,
      classArmId: selectedArm.id,
      classLevelId: selectedArm.classLevelId,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentTimetable?.id,
    currentTimetable?.sessionId,
    selectedArm?.id,
    selectedArm?.classLevelId,
  ]);

  // Only expose data that belongs to the selected arm, so the previous
  // arm's subjects never flash while the new fetch is in flight.
  // ASSUMPTION: teachingAssignments.classArm has an `id`.
  const assignments = useMemo(
    () =>
      teachingAssignments &&
      selectedArm &&
      teachingAssignments.classArm.id === selectedArm.id
        ? teachingAssignments
        : null,
    [teachingAssignments, selectedArm],
  );

  /* ----------------------------- handlers ----------------------------- */
  const changeClassArm = useCallback((value: string) => {
    setClassArmId(value);
    setPicked(null);
  }, []);

  const changeClassStage = useCallback((value: ClassStage | "") => {
    setClassStage(value);
    setClassLevelId("");
  }, []);

  const changeClassLevel = useCallback((value: string) => {
    setClassLevelId(value);
  }, []);

  // Clicking the already-picked subject clears the pick.
  const pickSubject = useCallback((subject: SubjectWithTeachers) => {
    setPicked((current) => {
      if (current?.subject.id === subject.id) return null;

      const assignment = subject.assignments[0];
      if (!assignment) return current; // no teacher: keep the current pick
      return { subject, assignment };
    });
  }, []);

  const clearPick = useCallback(() => setPicked(null), []);

  return {
    // class view
    sortedClassArms,
    classArmId,
    selectedArm,
    changeClassArm,
    // master grid
    sortedStages,
    levelsForStage,
    classStage,
    classLevelId,
    changeClassStage,
    changeClassLevel,
    // assignments
    assignments,
    assignmentsLoading,
    picked,
    pickSubject,
    clearPick,
  };
};
