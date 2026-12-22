import type { DayOfWeek } from "@/model/school/school.interface.js";
import {
  IDoubleSlot,
  IGeneratorPeriod,
  IGeneratorPeriodSchedule,
  ILessonDomain,
  ILessonUnit,
  ISlot,
} from "@/service/generator/generator.types.js";
import { GeneratorInputError } from "@/service/generator/generator-error.js";

/**
 * Input parameters required to build valid single-period slots across teaching days.
 */
interface GenerateAvailableSlotsInput {
  days: DayOfWeek[];
  periods: IGeneratorPeriod[];
  periodSchedules: IGeneratorPeriodSchedule[];
}

/**
 * Builds an ordered list of schedulable single lesson slots across the requested days.
 *
 * For each day, it resolves the single active `PeriodSchedule` covering that day,
 * filters for active `LESSON` periods (excluding breaks or display-only rows), sorts
 * them by sequence, and maps each period into a slot for that day.
 *
 * @throws {Error} If more than one active period schedule applies to the same day.
 */
export const generateAvailableSlots = ({
  days,
  periods,
  periodSchedules,
}: GenerateAvailableSlotsInput): ISlot[] => {
  if (new Set(days).size !== days.length) {
    throw new GeneratorInputError("Requested days must be unique.");
  }

  const slots: ISlot[] = [];

  for (const day of days) {
    // Only one active schedule should govern a teaching day (e.g., weekday vs. Friday).
    const applicableSchedules = periodSchedules.filter(
      (schedule) => schedule.isActive && schedule.applicableDays.includes(day),
    );

    if (applicableSchedules.length > 1) {
      throw new GeneratorInputError(
        `Multiple active period schedules apply to ${day}.`,
      );
    }

    const schedule = applicableSchedules[0];

    // Skip days with no active schedule configured.
    if (!schedule) {
      continue;
    }

    const activeSchedulePeriods = periods.filter(
      (period) => period.isActive && period.periodScheduleId === schedule.id,
    );
    const sequences = new Set<number>();
    for (const period of activeSchedulePeriods) {
      if (sequences.has(period.sequence)) {
        throw new GeneratorInputError(
          `Duplicate active period sequence ${period.sequence} in schedule ${schedule.id}.`,
        );
      }
      sequences.add(period.sequence);
    }

    // Keep active lesson periods belonging to this schedule in chronological sequence order.
    const availablePeriods = activeSchedulePeriods
      .filter((period) => period.kind === "LESSON")
      .sort((a, b) => a.sequence - b.sequence);

    for (const period of availablePeriods) {
      slots.push({
        day,
        period: {
          id: period.id,
          name: period.name,
          sequence: period.sequence,
          startTime: period.startTime,
          endTime: period.endTime,
        },
      });
    }
  }

  return slots;
};

/**
 * Derives valid back-to-back double period slots from ordered single slots.
 *
 * Must be called after `generateAvailableSlots` so slots are already grouped by day
 * and sorted by period sequence. Two consecutive slots qualify as a double slot when
 * they fall on the same day, have adjacent sequence numbers, and meet seamlessly
 * (`endTime` of the first equals `startTime` of the second, avoiding breaks/gaps).
 */
export const generateAvailableDoubleSlots = (slots: ISlot[]): IDoubleSlot[] => {
  const doubleSlots: IDoubleSlot[] = [];

  for (let i = 0; i < slots.length - 1; i++) {
    const currentSlot = slots[i];
    const nextSlot = slots[i + 1];

    // Ensure adjacency in both sequence and clock time so breaks/gaps are never spanned.
    if (
      currentSlot.day === nextSlot.day &&
      nextSlot.period.sequence - currentSlot.period.sequence === 1 &&
      currentSlot.period.endTime === nextSlot.period.startTime
    ) {
      doubleSlots.push({
        day: currentSlot.day,
        firstPeriod: currentSlot.period,
        secondPeriod: nextSlot.period,
      });
    }
  }

  return doubleSlots;
};

/**
 * Maps each lesson unit to its candidate slot domain based on required duration.
 *
 * Single-period lessons (`duration === 1`) receive `singleSlots`, while double-period
 * lessons (`duration === 2`) receive `doubleSlots` so the solver only considers
 * duration-compatible placements.
 */
export const generateLessonDomains = (
  lessonUnits: ILessonUnit[],
  singleSlots: ISlot[],
  doubleSlots: IDoubleSlot[],
): ILessonDomain[] => {
  const lessonDomains: ILessonDomain[] = [];

  for (const lessonUnit of lessonUnits) {
    if (lessonUnit.duration === 1) {
      lessonDomains.push({
        lesson: { ...lessonUnit, duration: 1 },
        slots: singleSlots,
      });
    } else if (lessonUnit.duration === 2) {
      lessonDomains.push({
        lesson: { ...lessonUnit, duration: 2 },
        slots: doubleSlots,
      });
    }
  }

  return lessonDomains;
};
