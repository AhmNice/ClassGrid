import type { DayOfWeek } from "../../../interface/schedule.interface";

export const slotKey = (day: DayOfWeek, periodId: string) =>
  `${day}:${periodId}`;
