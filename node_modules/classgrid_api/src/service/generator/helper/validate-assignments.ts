import type { IGeneratorTeachingAssignment } from "@/service/generator/generator.types.js";
import { GeneratorInputError } from "@/service/generator/generator-error.js";

interface ValidateAssignmentsInput {
  assignments: IGeneratorTeachingAssignment[];
  defaultMaxPeriodsPerDay: number;
}

/**
 * Validates teaching assignments and their daily/weekly period constraints
 * before running timetable generation.
 *
 * @param input - Assignments list and fallback daily period limit.
 * @throws {Error} When `defaultMaxPeriodsPerDay` or any assignment's period
 *   counts or double-period requirements are invalid.
 */
export const validateAssignments = ({
  assignments,
  defaultMaxPeriodsPerDay,
}: ValidateAssignmentsInput): void => {
  // Ensure the fallback daily period cap is a positive integer.
  if (
    !Number.isInteger(defaultMaxPeriodsPerDay) ||
    defaultMaxPeriodsPerDay < 1
  ) {
    throw new GeneratorInputError("Invalid defaultMaxPeriodsPerDay.");
  }

  for (const assignment of assignments) {
    // Every assignment must schedule at least one period per week.
    if (
      !Number.isInteger(assignment.periodsPerWeek) ||
      assignment.periodsPerWeek <= 0
    ) {
      throw new GeneratorInputError(
        `Assignment ${assignment.subjectName} has invalid periodsPerWeek.`,
      );
    }

    // Only validate an explicit override when one is set (null/undefined falls back to default).
    if (
      assignment.maxPeriodsPerDay !== null &&
      assignment.maxPeriodsPerDay !== undefined &&
      (!Number.isInteger(assignment.maxPeriodsPerDay) ||
        assignment.maxPeriodsPerDay < 1)
    ) {
      throw new GeneratorInputError(
        `Assignment ${assignment.subjectName} has invalid maxPeriodsPerDay.`,
      );
    }

    // Use the assignment-specific cap if set; otherwise fall back to the school/generator default.
    const maxPeriodsPerDay =
      assignment.maxPeriodsPerDay ?? defaultMaxPeriodsPerDay;

    // A double-period lesson needs at least 2 periods in the weekly allocation.
    if (assignment.requiresDoublePeriod && assignment.periodsPerWeek < 2) {
      throw new GeneratorInputError(
        `Assignment ${assignment.subjectName} requires a double period but has fewer than 2 periods per week.`,
      );
    }

    // A double-period lesson cannot be placed on a day capped at 1 period.
    if (assignment.requiresDoublePeriod && maxPeriodsPerDay < 2) {
      throw new GeneratorInputError(
        `Assignment ${assignment.subjectName} requires a double period but its daily limit is less than 2.`,
      );
    }
  }
};
