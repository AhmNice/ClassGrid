import type {
  ITimetableExportDocument,
  ITimetableExportPeriodSchedule,
} from "@/service/export/pdf/timetable/timetable-export.types.js";
import { DAY_ORDER, type IMasterGridRow } from "./master-grid.types.js";

export const getScheduleRows = (
  data: ITimetableExportDocument,
  schedule: ITimetableExportPeriodSchedule,
): IMasterGridRow[] => {
  const periodIds = new Set(schedule.periods.map((period) => period.id));
  const classes = data.classes.filter((timetableClass) =>
    timetableClass.days.some((day) =>
      day.entries.some((entry) => periodIds.has(entry.periodId)),
    ),
  );
  const rows: IMasterGridRow[] = [];

  for (const dayOfWeek of DAY_ORDER) {
    if (!schedule.applicableDays.includes(dayOfWeek)) continue;
    for (const timetableClass of classes) {
      const day = timetableClass.days.find(
        (item) => item.dayOfWeek === dayOfWeek,
      );
      if (day) rows.push({ dayOfWeek, timetableClass, day });
    }
  }
  return rows;
};

export const groupRowsByDay = (
  rows: IMasterGridRow[],
): Map<IMasterGridRow["dayOfWeek"], IMasterGridRow[]> => {
  const groups = new Map<IMasterGridRow["dayOfWeek"], IMasterGridRow[]>();
  for (const row of rows) {
    const group = groups.get(row.dayOfWeek) ?? [];
    group.push(row);
    groups.set(row.dayOfWeek, group);
  }
  return groups;
};
