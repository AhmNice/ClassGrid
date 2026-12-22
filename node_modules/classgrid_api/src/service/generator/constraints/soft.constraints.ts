import { IGeneratorTeacherAvailability } from "@/service/generator/generator.types.js";
import type { DayOfWeek } from "@/model/school/school.interface.js";

/**
 * Checks whether a teacher has marked any of the given `periodIds` as `PREFERRED`
 * on the specified `day`.
 *
 * Returns `1` if at least one matching availability record is marked `PREFERRED`
 * (useful as a binary soft-constraint reward), or `0` otherwise.
 *
 * @param availability - Teacher availability records for the schedule.
 * @param teacherId - Target teacher's ID.
 * @param day - Day of the week being evaluated.
 * @param periodIds - Period IDs in the candidate slot (1 ID for single, 2 for double).
 * @returns `1` when at least one period is preferred, otherwise `0`.
 */
export const countPreferredPeriods = ({
  availability,
  teacherId,
  day,
  periodIds,
}: {
  availability: IGeneratorTeacherAvailability[];
  teacherId: string;
  day: DayOfWeek;
  periodIds: string[];
}): number => {
  // Short-circuit on the first matching preferred period for the teacher and day.
  const hasPreferred = availability.some(
    (record) =>
      record.teacherId === teacherId &&
      record.dayOfWeek === day &&
      record.status === "PREFERRED" &&
      periodIds.includes(record.periodId),
  );

  return hasPreferred ? 1 : 0;
};
