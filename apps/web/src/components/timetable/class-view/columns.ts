import type { IPeriod } from "../../../interface/period.interface.ts";
import { LESSONS_BEFORE_BREAK } from "./constants";

export type Column =
  | { kind: "lesson"; period: IPeriod; number: number; breakAfter?: IPeriod }
  | { kind: "break"; period: IPeriod };

export const formatTimeRange = (start: string, end: string) =>
  `${start.slice(0, 5)}–${end.slice(0, 5)}`;

export const buildColumns = (periods: IPeriod[]): Column[] => {
  const lessons = periods.filter((p) => p.kind !== "BREAK");
  const dataBreak = periods.find((p) => p.kind === "BREAK") ?? null;

  const out: Column[] = lessons.map((period, i) => ({
    kind: "lesson",
    period,
    number: i + 1, // counts lessons only, so breaks don't skip numbers
  }));

  // Fewer lessons than the break position: only show a break if one is configured.
  if (lessons.length <= LESSONS_BEFORE_BREAK) {
    if (dataBreak) out.push({ kind: "break", period: dataBreak });
    return out;
  }

  const fourth = lessons[LESSONS_BEFORE_BREAK - 1];
  const fifth = lessons[LESSONS_BEFORE_BREAK];

  // Use the configured break, otherwise fill the gap between P4 and P5.
  const breakPeriod: IPeriod =
    dataBreak ??
    ({
      ...fourth,
      id: `break-after-${fourth.id}`,
      kind: "BREAK",
      startTime: fourth.endTime,
      endTime: fifth.startTime,
    } as IPeriod);

  const lessonCol = out[LESSONS_BEFORE_BREAK - 1];
  if (lessonCol.kind === "lesson") lessonCol.breakAfter = breakPeriod;

  return out;
};
