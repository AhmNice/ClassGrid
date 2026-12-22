import { useCallback } from "react";
import type { DayOfWeek } from "../interface/schedule.interface.ts";
import type { ITimetableEntryResponse } from "../interface/timetable-entry.interface.ts";
import type { AddedEntry } from "../components/timetable/useEntriesEditor.ts";

export interface LiveConflict {
  type: "ERROR" | "CONFLICT";
  dayOfWeek: DayOfWeek;
  periodId: string;
  message: string;
}

interface LiveEntry {
  classArmId: string;
  teacherId: string;
  assignmentId: string;
  subjectName: string;
  className: string;
  dayOfWeek: DayOfWeek;
  periodId: string;
}

const toLiveEntry = (entry: ITimetableEntryResponse): LiveEntry => ({
  classArmId: entry.classArmId,
  teacherId: entry.teacherId,
  assignmentId: entry.assignmentId,
  subjectName: entry.assignment.subject.name,
  className: [
    entry.assignment.classArm.classLevel.name,
    entry.assignment.classArm.name,
  ]
    .filter(Boolean)
    .join(" "),
  dayOfWeek: entry.dayOfWeek,
  periodId: entry.periodId,
});

export const useTimetableLiveConflict = (
  serverEntries: ITimetableEntryResponse[],
) => {
  const checkSlot = useCallback(
    ({
      classArmId,
      teacherId,
      assignmentId,
      dayOfWeek,
      periodId,
      localEntries,
    }: {
      classArmId: string;
      teacherId: string;
      assignmentId: string;
      dayOfWeek: DayOfWeek;
      periodId: string;
      localEntries?: AddedEntry[];
    }): LiveConflict | null => {
      const entries = [
        ...serverEntries.map(toLiveEntry),
        ...(localEntries ?? []).map((entry) => ({
          classArmId: entry.classArmId,
          teacherId: entry.teacherId,
          assignmentId: entry.assignmentId,
          subjectName: "another lesson",
          className: "another class",
          dayOfWeek: entry.dayOfWeek,
          periodId: entry.periodId,
        })),
      ];
      const sameSlot = entries.filter(
        (entry) => entry.dayOfWeek === dayOfWeek && entry.periodId === periodId,
      );

      const classConflict = sameSlot.find(
        (entry) =>
          entry.classArmId === classArmId &&
          entry.assignmentId !== assignmentId,
      );
      if (classConflict) {
        return {
          type: "CONFLICT",
          dayOfWeek,
          periodId,
          message: `This class already has ${classConflict.subjectName} during this period.`,
        };
      }

      const teacherConflict = sameSlot.find(
        (entry) =>
          entry.teacherId === teacherId && entry.classArmId !== classArmId,
      );
      if (teacherConflict) {
        return {
          type: "CONFLICT",
          dayOfWeek,
          periodId,
          message: `This teacher is already teaching ${teacherConflict.className} during this period.`,
        };
      }

      return null;
    },
    [serverEntries],
  );

  return { checkSlot };
};
