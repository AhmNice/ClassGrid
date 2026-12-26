import type {
  DayOfWeek,
  PreferredTimeOfDay,
} from "@/model/school/school.interface.js";
import { RestrictedTimeOfDay } from "@/model/subject/subject.interface.js";

export interface ITimeOfDaySettings {
  morningStartTime: string;
  afternoonStartTime: string;
}

export const DEFAULT_TIME_OF_DAY_SETTINGS: ITimeOfDaySettings = {
  morningStartTime: "12:00",
  afternoonStartTime: "12:00",
};

export interface IGenerateTimetableInput {
  days: DayOfWeek[];
  periods: IGeneratorPeriod[];
  periodSchedules: IGeneratorPeriodSchedule[];
  assignments: IGeneratorTeachingAssignment[];
  teacherAvailability: IGeneratorTeacherAvailability[];
  timeOfDaySettings: ITimeOfDaySettings;
  defaultMaxPeriodsPerDay: number;
  maxConsecutivePeriods: number;
  maxTeacherPeriodsPerWeek: number;
}

export interface IGeneratorPeriod {
  id: string;
  name: string;
  sequence: number;
  kind: "LESSON" | "BREAK";
  startTime: string;
  endTime: string;
  isActive: boolean;
  periodScheduleId: string | null;
}

export interface IGeneratorPeriodSchedule {
  id: string;
  applicableDays: DayOfWeek[];
  isActive: boolean;
}

export interface ISlot {
  day: DayOfWeek;
  period: {
    id: string;
    name: string;
    sequence: number;
    startTime: string;
    endTime: string;
  };
}
export interface ILessonUnit {
  id: string;
  assignmentId: string;
  subjectId: string;
  teacherId: string;
  classArmId: string;
  duration: 1 | 2;
  maxPeriodsPerDay: number;
  periodsPerWeek: number;
  preferredTimeOfDay: PreferredTimeOfDay | null;
  restrictedTimeOfDay: RestrictedTimeOfDay;
}
export interface IGeneratorTeachingAssignment {
  id: string;
  teacherId: string;
  subjectId: string;
  subjectName: string;
  classArmId: string;
  classArmName?: string;
  periodsPerWeek: number;
  isActive: boolean;
  requiresDoublePeriod: boolean;
  maxPeriodsPerDay: number | null;
  preferredTimeOfDay: PreferredTimeOfDay | null;
  restrictedTimeOfDay: RestrictedTimeOfDay;
}
export interface IDoubleSlot {
  day: DayOfWeek;
  firstPeriod: ISlot["period"];
  secondPeriod: ISlot["period"];
}

export type ILessonDomain =
  | {
      lesson: ILessonUnit & { duration: 1 };
      slots: ISlot[];
    }
  | {
      lesson: ILessonUnit & { duration: 2 };
      slots: IDoubleSlot[];
    };
export interface IPlacedLesson {
  lesson: ILessonUnit;
  day: DayOfWeek;
  periods: ISlot["period"][];
}
export interface IGeneratorTeacherAvailability {
  teacherId: string;
  dayOfWeek: DayOfWeek;
  periodId: string;
  status: "UNAVAILABLE" | "PREFERRED";
}
