import type {
  IGeneratorTeachingAssignment,
  ISlot,
} from "@/service/generator/generator.types.js";
import { GeneratorInputError } from "@/service/generator/generator-error.js";

/**
 * Validates that every active class arm's total weekly required periods do not
 * exceed the number of available timetable slots.
 *
 * @throws {Error} When a class arm requires more periods than `availableSlots.length`.
 */
export const validateClassArmCapacity = (
  assignments: IGeneratorTeachingAssignment[],
  availableSlots: ISlot[],
): void => {
  const assignmentGroup: Record<string, IGeneratorTeachingAssignment[]> = {};
  for (const assignment of assignments) {
    if (!assignment.isActive) continue;

    if (!assignmentGroup[assignment.classArmId]) {
      assignmentGroup[assignment.classArmId] = [];
    }
    assignmentGroup[assignment.classArmId].push(assignment);
  }

  for (const [classArmId, classAssignments] of Object.entries(
    assignmentGroup,
  )) {
    const totalRequiredPeriods = classAssignments.reduce(
      (total, assignment) => total + assignment.periodsPerWeek,
      0,
    );

    if (totalRequiredPeriods > availableSlots.length) {
      throw new GeneratorInputError(
        `Class arm ${classAssignments[0].classArmName ?? classArmId} requires ${totalRequiredPeriods} periods, but only ${availableSlots.length} slots are available.`,
      );
    }
  }
};
