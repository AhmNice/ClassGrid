import type {
  IGenerateTimetableInput,
  IPlacedLesson,
} from "@/service/generator/generator.types.js";
import { validateClassArmCapacity } from "@/service/generator/constraints/class-arm-capacity.js";
import {
  generateAvailableDoubleSlots,
  generateAvailableSlots,
  generateLessonDomains,
} from "@/service/generator/helper/generate-available-slots.js";
import { generateLessonUnits } from "@/service/generator/helper/generate-lesson-units.js";
import { validateAssignments } from "@/service/generator/helper/validate-assignments.js";
import { validateTeacherWeeklyCapacity } from "@/service/generator/helper/validate-teacher-weeklyCapacity.js";
import { CspSolver } from "@/service/generator/solver/csp.solver.js";
import { validateDoublePeriodCapacity } from "@/service/generator/helper/validate-double-period-capacity.js";
import {
  checkGenerationDeadline,
  GeneratorInputError,
  MAX_GENERATION_EXECUTION_TIME_MS,
} from "@/service/generator/generator-error.js";

/**
 * Main entry point for generating a timetable from school configuration.
 */
export const generateTimetable = (
  input: IGenerateTimetableInput,
  deadline = Date.now() + MAX_GENERATION_EXECUTION_TIME_MS,
): IPlacedLesson[] | null => {
  checkGenerationDeadline(deadline);
  if (
    !Number.isInteger(input.maxConsecutivePeriods) ||
    input.maxConsecutivePeriods < 1
  ) {
    throw new GeneratorInputError("Invalid maxConsecutivePeriods.");
  }
  if (
    !Number.isInteger(input.maxTeacherPeriodsPerWeek) ||
    input.maxTeacherPeriodsPerWeek < 1
  ) {
    throw new GeneratorInputError("Invalid maxTeacherPeriodsPerWeek.");
  }

  const activeAssignments = input.assignments.filter(
    (assignment) => assignment.isActive,
  );

  validateAssignments({
    assignments: activeAssignments,
    defaultMaxPeriodsPerDay: input.defaultMaxPeriodsPerDay,
  });
  validateTeacherWeeklyCapacity(
    activeAssignments,
    input.maxTeacherPeriodsPerWeek,
  );

  const availableSlots = generateAvailableSlots({
    days: input.days,
    periods: input.periods,
    periodSchedules: input.periodSchedules,
  });
  validateClassArmCapacity(activeAssignments, availableSlots);

  const doubleSlots = generateAvailableDoubleSlots(availableSlots);
  validateDoublePeriodCapacity(activeAssignments, doubleSlots);

  const lessonUnits = generateLessonUnits(
    activeAssignments,
    input.defaultMaxPeriodsPerDay,
  );
  const domains = generateLessonDomains(
    lessonUnits,
    availableSlots,
    doubleSlots,
  );

  checkGenerationDeadline(deadline);
  const solver = new CspSolver();
  return solver.solve({
    domains,
    availableSlots,
    timeOfDaySettings: input.timeOfDaySettings,
    maxConsecutivePeriods: input.maxConsecutivePeriods,
    maxTeacherPeriodsPerWeek: input.maxTeacherPeriodsPerWeek,
    teacherAvailability: input.teacherAvailability,
    deadline,
  });
};
