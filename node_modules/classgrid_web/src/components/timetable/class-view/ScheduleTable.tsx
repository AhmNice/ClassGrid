import { useMemo } from "react";
import type { DayOfWeek } from "../../../interface/schedule.interface.ts";
import type { IPeriod } from "../../../interface/period.interface.ts";
import { buildColumns } from "./columns";
import ScheduleHeading from "./ScheduleHeading";
import ScheduleHead from "./ScheduleHead";
import ScheduleBody from "./ScheduleBody";
import type { LessonData } from "./LessonCell";
import type { HighlightedSlot } from "./highlight";

interface ScheduleTableProps {
  title: string;
  subtitle: string;
  days: DayOfWeek[];
  periods: IPeriod[];
  /** Entries keyed by slotKey(day, periodId). */
  entries?: Record<string, LessonData>;
  highlightedSlots?: HighlightedSlot[];
  onEmptyClick?: (day: DayOfWeek, period: IPeriod) => void;
  onEntryClick?: (entry: LessonData) => void;
}

const ScheduleTable = ({
  title,
  subtitle,
  days,
  periods,
  entries,
  highlightedSlots,
  onEmptyClick,
  onEntryClick,
}: ScheduleTableProps) => {
  const columns = useMemo(
    () => buildColumns([...periods].sort((a, b) => a.sequence - b.sequence)),
    [periods],
  );

  return (
    <section className="flex flex-col gap-space-sm">
      <ScheduleHeading title={title} subtitle={subtitle} />

      {columns.length === 0 ? (
        <p className="rounded-sm border border-dashed border-outline-variant px-space-md py-space-lg text-center text-xs text-on-surface-variant">
          No periods configured for this schedule yet.
        </p>
      ) : (
        <div className="w-full overflow-auto rounded-md border border-outline-variant/40 bg-surface">
          <table className="w-full min-w-max border-collapse text-sm">
            <ScheduleHead columns={columns} />
            <ScheduleBody
              columns={columns}
              days={days}
              entries={entries}
              highlightedSlots={highlightedSlots}
              onEmptyClick={onEmptyClick}
              onEntryClick={onEntryClick}
            />
          </table>
        </div>
      )}
    </section>
  );
};

export default ScheduleTable;
