import type { DayOfWeek } from "../../../interface/schedule.interface";

export interface MasterEntry {
  id: string;
  dayOfWeek: DayOfWeek;
  periodId: string;
  classArmId: string;
  isLocked: boolean;
  assignment: {
    subject: { name: string; code: string | null };
    teacher: { title: string | null; firstName: string; lastName: string };
    classArm: { id: string; name: string; classLevel: { name: string } };
  };
  room: { name: string } | null;
}

export interface MasterClass {
  id: string;
  label: string;
}

export const slotKey = (day: DayOfWeek, classArmId: string, periodId: string) =>
  `${day}|${classArmId}|${periodId}`;
