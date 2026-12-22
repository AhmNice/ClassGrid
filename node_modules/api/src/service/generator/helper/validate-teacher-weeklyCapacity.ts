import type { IGeneratorTeachingAssignment } from "@/service/generator/generator.types.js";
import { GeneratorInputError } from "@/service/generator/generator-error.js";

/**
 * Validates that no active teaching assignment individually exceeds
 * `maxTeacherPeriodsPerWeek`. Combined teacher workload is enforced by the solver.
 *
 * @param assignments - Teaching assignments to evaluate before generation.
 * @param maxTeacherPeriodsPerWeek - Maximum allowed periods per teacher per week.
 * @throws {Error} When `maxTeacherPeriodsPerWeek` is not a positive integer, or
 *   when an active assignment individually exceeds the cap.
 */
export const validateTeacherWeeklyCapacity = (
  assignments: IGeneratorTeachingAssignment[],
  maxTeacherPeriodsPerWeek: number,
): void => {
  // Ensure the weekly per-teacher cap is a positive integer before checking loads.
  if (
    !Number.isInteger(maxTeacherPeriodsPerWeek) ||
    maxTeacherPeriodsPerWeek < 1
  ) {
    throw new GeneratorInputError("Invalid maxTeacherPeriodsPerWeek.");
  }

  for (const assignment of assignments) {
    if (!assignment.isActive) continue;

    if (assignment.periodsPerWeek > maxTeacherPeriodsPerWeek) {
      throw new GeneratorInputError(
        `Assignment ${assignment.id} requires ${assignment.periodsPerWeek} periods per week, but the teacher maximum is ${maxTeacherPeriodsPerWeek}.`,
      );
    }
  }
};
