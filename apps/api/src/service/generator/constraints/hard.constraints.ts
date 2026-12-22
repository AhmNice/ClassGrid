import type {
  IGeneratorTeacherAvailability,
  IPlacedLesson,
} from "@/service/generator/generator.types.js";
import type { DayOfWeek } from "@/model/school/school.interface.js";
import { validateClassArmCapacity } from "./class-arm-capacity.js";

/**
 * Checks whether two period time intervals overlap using half-open comparison
 * (`[startTime, endTime)`), so back-to-back periods (`endTime === startTime`)
 * do not count as overlapping.
 */
const periodsOverlap = (
  first: IPlacedLesson["periods"][number],
  second: IPlacedLesson["periods"][number],
): boolean => {
  return first.startTime < second.endTime && second.startTime < first.endTime;
};

/**
 * Returns `true` if two placed lessons fall on the same day and share any
 * overlapping period time window.
 */
const hasTimeOverlap = (
  firstLesson: IPlacedLesson,
  secondLesson: IPlacedLesson,
): boolean => {
  if (firstLesson.day !== secondLesson.day) {
    return false;
  }

  return firstLesson.periods.some((firstPeriod) =>
    secondLesson.periods.some((secondPeriod) =>
      periodsOverlap(firstPeriod, secondPeriod),
    ),
  );
};

/**
 * Checks whether two placed lessons collide for the same class arm on the same day.
 */
export const hasClassArmConflict = (
  placedLesson: IPlacedLesson,
  otherLesson: IPlacedLesson,
): boolean => {
  return (
    placedLesson.lesson.classArmId === otherLesson.lesson.classArmId &&
    hasTimeOverlap(placedLesson, otherLesson)
  );
};

/**
 * Checks whether two placed lessons collide for the same teacher on the same day.
 */
export const hasTeacherConflict = (
  placedLesson: IPlacedLesson,
  otherLesson: IPlacedLesson,
): boolean => {
  return (
    placedLesson.lesson.teacherId === otherLesson.lesson.teacherId &&
    hasTimeOverlap(placedLesson, otherLesson)
  );
};

/**
 * Returns `true` if two placed lessons conflict for either the same class arm
 * or the same teacher at overlapping times.
 */
export const hasConflict = (
  placedLesson: IPlacedLesson,
  otherLesson: IPlacedLesson,
): boolean => {
  return (
    hasClassArmConflict(placedLesson, otherLesson) ||
    hasTeacherConflict(placedLesson, otherLesson)
  );
};

/**
 * Checks whether adding `candidate` would push total daily periods for its
 * teaching assignment (`assignmentId`) past `maxPeriodsPerDay`.
 */
export const hasExceededDailyLimit = (
  timetable: IPlacedLesson[],
  candidate: IPlacedLesson,
  maxPeriodsPerDay: number,
): boolean => {
  const lessonsPeriodsOnSameDay = timetable
    .filter(
      (placedLesson) =>
        placedLesson.lesson.assignmentId === candidate.lesson.assignmentId &&
        placedLesson.day === candidate.day,
    )
    .reduce((total, placedLesson) => total + placedLesson.periods.length, 0);

  const totalPeriods = lessonsPeriodsOnSameDay + candidate.periods.length;

  return totalPeriods > maxPeriodsPerDay;
};

/**
 * Checks whether adding `candidate` would push total weekly periods for its
 * teaching assignment (`assignmentId`) past `periodsPerWeek`.
 */
export const hasReachedWeeklyLimit = (
  timetable: IPlacedLesson[],
  candidate: IPlacedLesson,
  periodsPerWeek: number,
): boolean => {
  const lessonsPeriodsInWeek = timetable
    .filter(
      (placedLesson) =>
        placedLesson.lesson.assignmentId === candidate.lesson.assignmentId,
    )
    .reduce(
      (totalPeriods, placedLesson) =>
        totalPeriods + placedLesson.periods.length,
      0,
    );

  return lessonsPeriodsInWeek + candidate.periods.length > periodsPerWeek;
};

/**
 * Checks whether a teacher exceeds `maxConsecutivePeriods` back-to-back
 * scheduled periods on any single day (counting a double lesson as 2 periods).
 *
 * Groups the teacher's placed lessons by day, sorts each day's lessons by
 * starting period sequence without mutating the input array, and sums period
 * durations across adjacent lessons whose sequences step by 1 with matching
 * clock boundaries.
 */
export const hasExceededMaxConsecutivePeriods = (
  timetable: IPlacedLesson[],
  teacherId: string,
  maxConsecutivePeriods: number,
): boolean => {
  const teacherLessons = timetable.filter(
    (lesson) => lesson.lesson.teacherId === teacherId,
  );

  // Group by day so consecutive period streaks never cross day boundaries.
  const dayGroups: Record<string, IPlacedLesson[]> = {};

  for (const lesson of teacherLessons) {
    if (!dayGroups[lesson.day]) {
      dayGroups[lesson.day] = [];
    }

    dayGroups[lesson.day].push(lesson);
  }

  for (const dayLessons of Object.values(dayGroups)) {
    // Copy before sorting so the caller's array order remains unchanged.
    const sortedLessons = [...dayLessons].sort(
      (a, b) => (a.periods[0]?.sequence ?? 0) - (b.periods[0]?.sequence ?? 0),
    );

    if (sortedLessons.length === 0) continue;

    // Seed with the first lesson's period count (double period = 2).
    let consecutivePeriods = sortedLessons[0].periods.length;

    if (consecutivePeriods > maxConsecutivePeriods) {
      return true;
    }

    for (let i = 1; i < sortedLessons.length; i++) {
      const previousLesson = sortedLessons[i - 1];
      const currentLesson = sortedLessons[i];

      if (!previousLesson || !currentLesson) continue;

      const previousLastPeriod =
        previousLesson.periods[previousLesson.periods.length - 1];
      const currentFirstPeriod = currentLesson.periods[0];

      if (!previousLastPeriod || !currentFirstPeriod) continue;

      // Require adjacent sequence numbers and contiguous clock boundaries (no gaps).
      const areConsecutive =
        previousLastPeriod.sequence + 1 === currentFirstPeriod.sequence &&
        previousLastPeriod.endTime === currentFirstPeriod.startTime;

      if (areConsecutive) {
        consecutivePeriods += currentLesson.periods.length;
      } else {
        // Reset streak when a break or free slot separates the two lessons.
        consecutivePeriods = currentLesson.periods.length;
      }

      if (consecutivePeriods > maxConsecutivePeriods) {
        return true;
      }
    }
  }

  return false;
};

/**
 * Checks whether a teacher's total placed periods across the week exceed
 * `maxTeacherPeriodsPerWeek`.
 */
export const hasExceededTeacherWeeklyLimit = (
  timetable: IPlacedLesson[],
  teacherId: string,
  maxTeacherPeriodsPerWeek: number,
): boolean => {
  const teacherLessons = timetable.filter(
    (lesson) => lesson.lesson.teacherId === teacherId,
  );

  const totalPeriods = teacherLessons.reduce(
    (sum, lesson) => sum + lesson.periods.length,
    0,
  );

  return totalPeriods > maxTeacherPeriodsPerWeek;
};

/**
 * Returns `true` if any of the given `periodIds` on `day` is marked
 * `UNAVAILABLE` for `teacherId`.
 */
export const hasTeacherUnavailablePeriod = ({
  availability,
  teacherId,
  day,
  periodIds,
}: {
  availability: IGeneratorTeacherAvailability[];
  teacherId: string;
  day: DayOfWeek;
  periodIds: string[];
}): boolean => {
  return availability.some(
    (entry) =>
      entry.teacherId === teacherId &&
      entry.dayOfWeek === day &&
      entry.status === "UNAVAILABLE" &&
      periodIds.includes(entry.periodId),
  );
};

/**
 * Registry of all hard constraint checks and pre-generation capacity validators.
 */
export const hardConstraints = {
  hasClassArmConflict,
  hasTeacherConflict,
  hasConflict,
  hasExceededDailyLimit,
  hasReachedWeeklyLimit,
  hasExceededMaxConsecutivePeriods,
  hasExceededTeacherWeeklyLimit,
  hasTeacherUnavailablePeriod,
  validateClassArmCapacity,
} as const;
