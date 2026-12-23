import {
  IGeneratorTeacherAvailability,
  ILessonUnit,
  ISlot,
  ITimeOfDaySettings,
} from "@/service/generator/generator.types.js";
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

const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
};
/**
 * Calculates the minute-weighted proportion of a lesson's periods that fall
 * within its preferred time-of-day window.
 *
 * Returns `0` when no preference is set, `preferredTimeOfDay` is `"ANYTIME"`,
 * `periods` is empty, or total scheduled duration is zero.
 *
 * @param params - Preference, candidate periods, and day-part boundaries.
 * @returns A ratio in `[0, 1]` representing the proportion of preferred minutes to total minutes.
 */
export const calculateTimeOfDayPreference = ({
  preferredTimeOfDay,
  periods,
  settings,
}: {
  preferredTimeOfDay: ILessonUnit["preferredTimeOfDay"];
  periods: ISlot["period"][];
  settings: ITimeOfDaySettings;
}): number => {
  // Neutral/unconstrained preferences contribute no directional bonus.
  if (
    !preferredTimeOfDay ||
    preferredTimeOfDay === "ANYTIME" ||
    periods.length === 0
  ) {
    return 0;
  }

  const morningStart = timeToMinutes(settings.morningStartTime);
  const afternoonStart = timeToMinutes(settings.afternoonStartTime);

  let totalMinutes = 0;
  let preferredMinutes = 0;

  for (const period of periods) {
    const start = timeToMinutes(period.startTime);
    const end = timeToMinutes(period.endTime);
    const duration = Math.max(0, end - start);

    totalMinutes += duration;

    if (duration === 0) continue;

    if (preferredTimeOfDay === "MORNING") {
      // Morning window runs up to afternoonStart so straddling slots are prorated.
      const overlap = Math.max(
        0,
        Math.min(end, afternoonStart) - Math.max(start, morningStart),
      );
      preferredMinutes += overlap;
    } else {
      // Afternoon window starts at afternoonStart; clamp to end if you add a day cutoff.
      const overlap = Math.max(0, end - Math.max(start, afternoonStart));
      preferredMinutes += overlap;
    }
  }

  return totalMinutes > 0 ? preferredMinutes / totalMinutes : 0;
};
