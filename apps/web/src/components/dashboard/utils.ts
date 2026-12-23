import type { ITimetableListItem } from "../../interface/timetable.interface";

export const dateValue = (value: Date | string | null | undefined) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const timetableHref = (item: ITimetableListItem) =>
  item.status === "DRAFT" ? `/timetable-editor/${item.id}/edit` : `/timetables/${item.id}`;
