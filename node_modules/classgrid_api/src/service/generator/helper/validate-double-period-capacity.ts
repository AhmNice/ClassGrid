import type {
  IDoubleSlot,
  IGeneratorTeachingAssignment,
} from "@/service/generator/generator.types.js";
import { GeneratorInputError } from "@/service/generator/generator-error.js";

export const validateDoublePeriodCapacity = (
  assignments: IGeneratorTeachingAssignment[],
  availableDoubleSlots: IDoubleSlot[],
): void => {
  const classArmAssignmentsGroup: Record<
    string,
    IGeneratorTeachingAssignment[]
  > = {};

  for (const assignment of assignments) {
    if (!assignment.isActive || !assignment.requiresDoublePeriod) {
      continue;
    }

    if (!classArmAssignmentsGroup[assignment.classArmId]) {
      classArmAssignmentsGroup[assignment.classArmId] = [];
    }

    classArmAssignmentsGroup[assignment.classArmId].push(assignment);
  }

  for (const [classArmId, classAssignments] of Object.entries(
    classArmAssignmentsGroup,
  )) {
    const totalRequiredDoublePeriods = classAssignments.length;

    if (totalRequiredDoublePeriods > availableDoubleSlots.length) {
      throw new GeneratorInputError(
        `Class arm ${classAssignments[0].classArmName ?? classArmId} requires ${totalRequiredDoublePeriods} double periods, but only ${availableDoubleSlots.length} double slots are available.`,
      );
    }
  }
};
