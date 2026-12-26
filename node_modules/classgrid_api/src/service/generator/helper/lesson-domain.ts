import {
  IDoubleSlot,
  IGeneratorTeacherAvailability,
  ILessonDomain,
  IPlacedLesson,
  ISlot,
  ITimeOfDaySettings,
  DEFAULT_TIME_OF_DAY_SETTINGS,
} from "@/service/generator/generator.types.js";
import {
  hasConflict,
  hasExceededDailyLimit,
  hasExceededMaxConsecutivePeriods,
  hasExceededTeacherWeeklyLimit,
  hasReachedWeeklyLimit,
  hasTeacherUnavailablePeriod,
} from "@/service/generator/constraints/hard.constraints.js";
import { checkGenerationDeadline } from "@/service/generator/generator-error.js";
import { checkSubjectRestriction } from "@/service/generator/helper/checkRestriction.js";

export const createPlacedLesson = (
  domain: ILessonDomain,
  slot: IDoubleSlot | ISlot,
): IPlacedLesson => {
  if (domain.lesson.duration === 1) {
    const singleSlot = slot as ISlot;

    return {
      lesson: domain.lesson,
      day: singleSlot.day,
      periods: [singleSlot.period],
    };
  }

  const doubleSlot = slot as IDoubleSlot;

  return {
    lesson: domain.lesson,
    day: doubleSlot.day,
    periods: [doubleSlot.firstPeriod, doubleSlot.secondPeriod],
  };
};

interface IsValidPlacementInput {
  candidate: IPlacedLesson;
  timetable: IPlacedLesson[];
  timeOfDaySettings?: ITimeOfDaySettings;
  maxConsecutivePeriods?: number;
  maxTeacherPeriodsPerWeek?: number;
  teacherAvailability?: IGeneratorTeacherAvailability[];
  deadline?: number;
}

export const isValidPlacement = ({
  candidate,
  timetable,
  timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS,
  maxConsecutivePeriods = 3,
  maxTeacherPeriodsPerWeek = 25,
  teacherAvailability = [],
  deadline,
}: IsValidPlacementInput): boolean => {
  checkGenerationDeadline(deadline);
  const timetableWithCandidate = [...timetable, candidate];

  return (
    !timetable.some((placedLesson) => hasConflict(candidate, placedLesson)) &&
    !hasExceededDailyLimit(
      timetable,
      candidate,
      candidate.lesson.maxPeriodsPerDay,
    ) &&
    !hasReachedWeeklyLimit(
      timetable,
      candidate,
      candidate.lesson.periodsPerWeek,
    ) &&
    !hasExceededMaxConsecutivePeriods(
      timetableWithCandidate,
      candidate.lesson.teacherId,
      maxConsecutivePeriods,
    ) &&
    !hasExceededTeacherWeeklyLimit(
      timetableWithCandidate,
      candidate.lesson.teacherId,
      maxTeacherPeriodsPerWeek,
    ) &&
    !hasTeacherUnavailablePeriod({
      availability: teacherAvailability,
      teacherId: candidate.lesson.teacherId,
      day: candidate.day,
      periodIds: candidate.periods.map((period) => period.id),
    }) &&
    checkSubjectRestriction(candidate, timeOfDaySettings)
  );
};

interface FilterDomainInput {
  domain: ILessonDomain;
  timetable: IPlacedLesson[];
  timeOfDaySettings?: ITimeOfDaySettings;
  maxConsecutivePeriods?: number;
  maxTeacherPeriodsPerWeek?: number;
  teacherAvailability?: IGeneratorTeacherAvailability[];
  deadline?: number;
}

export const filterDomain = ({
  domain,
  timetable,
  timeOfDaySettings = DEFAULT_TIME_OF_DAY_SETTINGS,
  maxConsecutivePeriods = 3, // ToDo: use timetable configuration instead of hardcoding this value
  maxTeacherPeriodsPerWeek = 25, // ToDo: use timetable configuration instead of hardcoding this value
  teacherAvailability = [], // ToDo: use timetable configuration instead of hardcoding this value
  deadline,
}: FilterDomainInput): ILessonDomain => {
  if (domain.lesson.duration === 1) {
    const singleDomain = domain as Extract<
      ILessonDomain,
      { lesson: { duration: 1 } }
    >;

    const availableSlots: ISlot[] = singleDomain.slots.filter((slot) => {
      checkGenerationDeadline(deadline);
      const candidate = createPlacedLesson(singleDomain, slot);
      return isValidPlacement({
        candidate,
        timetable,
        maxConsecutivePeriods,
        maxTeacherPeriodsPerWeek,
        teacherAvailability,
        timeOfDaySettings,
        deadline,
      });
    });

    return {
      ...singleDomain,
      slots: availableSlots,
    };
  }

  const doubleDomain = domain as Extract<
    ILessonDomain,
    { lesson: { duration: 2 } }
  >;

  const availableSlots: IDoubleSlot[] = doubleDomain.slots.filter((slot) => {
    checkGenerationDeadline(deadline);
    const candidate = createPlacedLesson(doubleDomain, slot);
    return isValidPlacement({
      candidate,
      timetable,
      maxConsecutivePeriods,
      maxTeacherPeriodsPerWeek,
      teacherAvailability,
      timeOfDaySettings,
      deadline,
    });
  });

  return {
    ...doubleDomain,
    slots: availableSlots,
  };
};
