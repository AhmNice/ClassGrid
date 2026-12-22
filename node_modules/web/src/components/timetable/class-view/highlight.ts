import type { DayOfWeek } from "../../../interface/schedule.interface.ts";

export interface HighlightedSlot {
  dayOfWeek: DayOfWeek;
  periodId: string;
  type: "ERROR" | "CONFLICT";
  message?: string;
}
