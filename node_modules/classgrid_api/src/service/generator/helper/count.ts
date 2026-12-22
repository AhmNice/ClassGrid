import { IPlacedLesson, ISlot } from "@/service/generator/generator.types.js";

/**
 * Groups placed lessons by class arm and day (`${classArmId}-${day}`) so gaps
 * are evaluated independently for each class on each teaching day.
 */
const groupByKey = (lessons: IPlacedLesson[]): Map<string, IPlacedLesson[]> => {
  const lessonsByGroup = new Map<string, IPlacedLesson[]>();

  for (const lesson of lessons) {
    const key = `${lesson.lesson.classArmId}-${lesson.day}`;

    if (!lessonsByGroup.has(key)) {
      lessonsByGroup.set(key, []);
    }

    lessonsByGroup.get(key)?.push(lesson);
  }

  return lessonsByGroup;
};

/**
 * Counts unoccupied teaching slots between a class arm's first and last
 * scheduled lesson on each day.
 *
 * Groups `lessons` by `${classArmId}-${day}` without mutating the input array,
 * finds the earliest and latest occupied period sequence for each class-day
 * group, and counts matching `availableSlots` on that day between those bounds
 * whose period ID is not occupied.
 */
export const countGaps = (
  lessons: IPlacedLesson[],
  availableSlots: ISlot[],
): number => {
  const groupedLessons = groupByKey(lessons);

  let gapCount = 0;

  for (const dayLessons of groupedLessons.values()) {
    // All lessons in this group share the same class arm and day.
    const day = dayLessons[0]?.day;

    if (!day) continue;

    // Collect occupied period sequences and IDs across all lessons in this group.
    const occupiedSequences = dayLessons.flatMap((lesson) =>
      lesson.periods.map((period) => period.sequence),
    );
    if (occupiedSequences.length === 0) continue;

    const occupiedPeriodIds = new Set(
      dayLessons.flatMap((lesson) => lesson.periods.map((period) => period.id)),
    );

    const firstPeriod = Math.min(...occupiedSequences);
    const lastPeriod = Math.max(...occupiedSequences);

    // Filter to schedulable slots for this day so breaks or other days are excluded.
    const daySlots = availableSlots.filter((slot) => slot.day === day);

    // Count free teaching slots strictly between the first and last occupied period.
    const emptySlots = daySlots.filter(
      (slot) =>
        slot.period.sequence > firstPeriod &&
        slot.period.sequence < lastPeriod &&
        !occupiedPeriodIds.has(slot.period.id),
    );

    gapCount += emptySlots.length;
  }

  return gapCount;
};
