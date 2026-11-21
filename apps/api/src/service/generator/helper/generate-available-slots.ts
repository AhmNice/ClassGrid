import type { DayOfWeek } from "@/model/school/school.interface.js";
import {
  IDoubleSlot,
  IGeneratorPeriod,
  IGeneratorPeriodSchedule,
  ILessonDomain,
  ILessonUnit,
  ISlot,
} from "@/service/generator/generator.types.js";

interface GenerateAvailableSlotsInput {
  days: DayOfWeek[];
  periods: IGeneratorPeriod[];
  periodSchedules: IGeneratorPeriodSchedule[];
}

export const generateAvailableSlots = ({
  days,
  periods,
  periodSchedules,
}: GenerateAvailableSlotsInput): ISlot[] => {
  const slots: ISlot[] = [];

  for (const day of days) {
    const applicableSchedules = periodSchedules.filter(
      (schedule) => schedule.isActive && schedule.applicableDays.includes(day),
    );

    if (applicableSchedules.length > 1) {
      throw new Error(`Multiple active period schedules apply to ${day}.`);
    }

    const schedule = applicableSchedules[0];

    if (!schedule) {
      continue;
    }

    const availablePeriods = periods
      .filter(
        (period) =>
          period.isActive &&
          period.kind === "LESSON" &&
          period.periodScheduleScheduleId === schedule.scheduleId,
      )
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

export const generateAvailableDoubleSlots = (slots: ISlot[]): IDoubleSlot[] => {
  const doubleSlots: IDoubleSlot[] = [];

  for (let i = 0; i < slots.length - 1; i++) {
    const currentSlot = slots[i];
    const nextSlot = slots[i + 1];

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
