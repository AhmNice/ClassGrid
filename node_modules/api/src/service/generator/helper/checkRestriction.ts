import {
  IPlacedLesson,
  ITimeOfDaySettings,
} from "@/service/generator/generator.types.js";

const timeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);

  return hours * 60 + minutes;
};

/**
 * Checks that every period in a placement falls entirely within the lesson's
 * allowed time of day. Periods crossing the morning/afternoon boundary fail.
 */
export const checkSubjectRestriction = (
  candidate: IPlacedLesson,
  settings: ITimeOfDaySettings,
): boolean => {
  if (candidate.periods.length === 0) return false;
  const restriction = candidate.lesson.restrictedTimeOfDay;

  if (!restriction || restriction === "NONE") return true;

  const morningStart = timeToMinutes(settings.morningStartTime);
  const afternoonStart = timeToMinutes(settings.afternoonStartTime);

  return candidate.periods.every((period) => {
    const start = timeToMinutes(period.startTime);
    const end = timeToMinutes(period.endTime);

    if (restriction === "MORNING") {
      return start >= morningStart && end <= afternoonStart;
    }

    return start >= afternoonStart;
  });
};
