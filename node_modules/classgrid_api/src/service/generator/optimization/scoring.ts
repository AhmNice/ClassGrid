import type { IPlacedLesson } from "@/service/generator/generator.types.js";

/**
 * Counts how many distinct days of the week a given teaching assignment
 * (`assignmentId`) currently appears on in the timetable.
 */
export const countTeachingDays = (
  timetable: IPlacedLesson[],
  assignmentId: string,
): number => {
  // Deduplicate days with a Set so multiple lessons on the same day count once.
  const teachingDays = new Set(
    timetable
      .filter(
        (placedLesson) => placedLesson.lesson.assignmentId === assignmentId,
      )
      .map((placedLesson) => placedLesson.day),
  );

  return teachingDays.size;
};

/**
 * Computes the spread score for an assignment based on how many distinct days
 * its lessons are distributed across (higher means more spread out).
 */
export const calculateDistributionScore = (
  timetable: IPlacedLesson[],
  assignmentId: string,
): number => {
  return countTeachingDays(timetable, assignmentId);
};

/**
 * Returns the marginal gain (`1` or `0`) in spread score if `candidate` is
 * added to `timetable`: `1` when placing `candidate` introduces a new day for
 * that assignment, or `0` when the assignment already has a lesson that day.
 */
export const calculateDistributionGain = (
  timetable: IPlacedLesson[],
  candidate: IPlacedLesson,
): number => {
  const assignmentId = candidate.lesson.assignmentId;
  const currentScore = calculateDistributionScore(timetable, assignmentId);

  // Avoid extra array allocation/filtering: a new day is gained only if this
  // assignment has no existing lesson on `candidate.day`.
  const hasLessonOnCandidateDay = timetable.some(
    (placedLesson) =>
      placedLesson.lesson.assignmentId === assignmentId &&
      placedLesson.day === candidate.day,
  );

  const newScore = hasLessonOnCandidateDay ? currentScore : currentScore + 1;
  return newScore - currentScore;
};

/**
 * Calculates how concentrated an assignment's lessons are across period
 * positions. Lower scores indicate a more balanced distribution.
 */
export const calculatePeriodDistributionScore = (
  timetable: IPlacedLesson[],
  assignmentId: string,
): number => {
  const periodCounts = new Map<number, number>();

  for (const placedLesson of timetable) {
    if (placedLesson.lesson.assignmentId !== assignmentId) continue;

    for (const period of placedLesson.periods) {
      const count = periodCounts.get(period.sequence) ?? 0;
      periodCounts.set(period.sequence, count + 1);
    }
  }

  return [...periodCounts.values()].reduce(
    (total, count) => total + count ** 2,
    0,
  );
};

/**
 * Returns the marginal improvement in period-position distribution
 * when a candidate lesson is added.
 *
 * Higher values are better. A less negative value means less additional
 * concentration. Double periods contribute to both occupied positions.
 */
export const calculatePeriodDistributionGain = (
  timetable: IPlacedLesson[],
  candidate: IPlacedLesson,
): number => {
  const assignmentId = candidate.lesson.assignmentId;

  const periodCounts = new Map<number, number>();

  for (const placedLesson of timetable) {
    if (placedLesson.lesson.assignmentId !== assignmentId) continue;

    for (const period of placedLesson.periods) {
      const count = periodCounts.get(period.sequence) ?? 0;
      periodCounts.set(period.sequence, count + 1);
    }
  }

  let penaltyIncrease = 0;

  for (const period of candidate.periods) {
    const count = periodCounts.get(period.sequence) ?? 0;

    penaltyIncrease += 2 * count + 1;
    periodCounts.set(period.sequence, count + 1);
  }

  return -penaltyIncrease;
};
