import { useEffect, useState } from "react";
import type { Entries } from "../components/timetable/useEntriesEditor.ts";
import { slotKey } from "../components/timetable/class-view/scheduleUtils.ts";
import type { EntriesByArm } from "../components/timetable/useEntriesEditor.ts";
import type { ITimetableEntryResponse } from "../interface/timetable-entry.interface.ts";
import type { RequestResponse } from "../interface/common.interface.ts";

interface UseTimetableClassEntriesOptions {
  timetableId?: string;
  classArmId: string;
  fetchEntries: (
    timetableId: string,
    classArmId: string,
  ) => Promise<RequestResponse<ITimetableEntryResponse[]>>;
  hydrate: (armId: string, entries: Entries) => void;
  restore: (entries: EntriesByArm) => void;
  offlineDraft?: { arms: EntriesByArm } | null;
}

const mapEntries = (entries: ITimetableEntryResponse[]): Entries =>
  Object.fromEntries(
    entries.map((entry) => [
      slotKey(entry.dayOfWeek, entry.periodId),
      {
        id: entry.id,
        assignmentId: entry.assignmentId,
        teacherId: entry.teacherId,
        subject: {
          name: entry.assignment.subject.name,
          code: entry.assignment.subject.code,
        },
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
  );

export const useTimetableClassEntries = ({
  timetableId,
  classArmId,
  fetchEntries,
  hydrate,
  restore,
  offlineDraft,
}: UseTimetableClassEntriesOptions) => {
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!timetableId || !classArmId) return;

    let cancelled = false;
    setIsLoading(true);

    void fetchEntries(timetableId, classArmId).then((result) => {
      if (cancelled) return;
      setIsLoading(false);
      if (!result.success || !result.data) return;

      hydrate(classArmId, mapEntries(result.data));
      if (offlineDraft) restore(offlineDraft.arms);
    });

    return () => {
      cancelled = true;
      setIsLoading(false);
    };
  }, [timetableId, classArmId, fetchEntries, hydrate, restore, offlineDraft]);

  return { isLoading };
};
