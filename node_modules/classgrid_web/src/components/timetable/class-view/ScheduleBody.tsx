import { memo, useMemo } from "react";
import type { ReactElement } from "react";
import type { DayOfWeek } from "../../../interface/schedule.interface.ts";
import type { IPeriod } from "../../../interface/period.interface.ts";
import { DAY_LABEL } from "./constants";
import type { Column } from "./columns";
import { BreakBodyCell } from "./BreakCells";
import LessonCell, { type LessonData } from "./LessonCell";
import type { HighlightedSlot } from "./highlight";
import { slotKey } from "./scheduleUtils";

interface ScheduleBodyProps {
  columns: Column[];
  days: DayOfWeek[];
  /** Entries keyed by slotKey(day, periodId). */
  entries?: Record<string, LessonData>;
  highlightedSlots?: HighlightedSlot[];
  onEmptyClick?: (day: DayOfWeek, period: IPeriod) => void;
  onEntryClick?: (entry: LessonData) => void;
}

const ScheduleBody = memo(function ScheduleBody({
  columns,
  days,
  entries = {},
  highlightedSlots = [],
  onEmptyClick,
  onEntryClick,
}: ScheduleBodyProps) {
  const highlightsBySlot = useMemo(
    () =>
      new Map(
        highlightedSlots.map((slot) => [
          slotKey(slot.dayOfWeek, slot.periodId),
          slot,
        ]),
      ),
    [highlightedSlots],
  );

  return (
    <tbody>
      {days.map((day, rowIdx) => (
        <tr key={day} className="border-b border-outline-variant/40">
          <th
            scope="row"
            className="sticky left-0 z-10 w-24 border-r border-outline-variant/40 bg-surface-container px-space-md py-space-sm text-left text-xs font-medium text-on-surface-variant"
          >
            {DAY_LABEL[day]}
          </th>

          {columns.flatMap((col) => {
            // Break cells span every day row, so only render them in the first row.
            if (col.kind === "break") {
              if (rowIdx !== 0) return [];
              return [
                <BreakBodyCell
                  key={col.period.id}
                  period={col.period}
                  rowSpan={days.length}
                />,
              ];
            }

            const highlight = highlightsBySlot.get(slotKey(day, col.period.id));
            const cells: ReactElement[] = [
              <LessonCell
                key={col.period.id}
                data={entries[slotKey(day, col.period.id)]}
                highlightType={highlight?.type}
                highlightMessage={highlight?.message}
                slotLabel={`${DAY_LABEL[day]}, P${col.number}`}
                onClick={
                  onEmptyClick ? () => onEmptyClick(day, col.period) : undefined
                }
                onEntryClick={onEntryClick}
              />,
            ];

            if (col.breakAfter && rowIdx === 0) {
              cells.push(
                <BreakBodyCell
                  key={`break-after-${col.period.id}`}
                  period={col.breakAfter}
                  rowSpan={days.length}
                />,
              );
            }

            return cells;
          })}
        </tr>
      ))}
    </tbody>
  );
});

export default ScheduleBody;
