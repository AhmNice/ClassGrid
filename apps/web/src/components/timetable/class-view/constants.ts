import type { DayOfWeek } from "../../../interface/schedule.interface.ts";

export const WEEKDAY_DAYS: DayOfWeek[] = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
];

export const FRIDAY_DAYS: DayOfWeek[] = ["FRIDAY"];

export const DAY_LABEL: Record<DayOfWeek, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
};

export const LESSONS_BEFORE_BREAK = 4;
