import { memo } from "react";
import { FRIDAY_DAYS, WEEKDAY_DAYS } from "./class-view/constants";
import { useSchedulePeriods } from "./class-view/useSchedulePeriods";
import ScheduleTable from "./class-view/ScheduleTable";
import ClassViewSkeleton from "./class-view/ClassViewSkeleton";
import type { LessonData } from "./class-view/LessonCell.tsx";
import type { DayOfWeek } from "../../interface/schedule.interface.ts";
import type { IPeriod } from "../../interface/period.interface.ts";
import type { HighlightedSlot } from "./class-view/highlight";

interface ClassViewProps {
  entries?: Record<string, LessonData>;
  highlightedSlots?: HighlightedSlot[];
  onEmptyClick?: (day: DayOfWeek, period: IPeriod) => void;
  onEntryClick?: (entry: LessonData) => void;
}

const ClassView = memo(function ClassView({
  entries,
  highlightedSlots,
  onEmptyClick,
  onEntryClick,
}: ClassViewProps) {
  const { weekdayPeriods, fridayPeriods, showSkeleton } = useSchedulePeriods();

  if (showSkeleton) return <ClassViewSkeleton />;

  return (
    <div className="flex flex-col gap-space-lg">
      <ScheduleTable
        title="Weekday Schedule"
        subtitle="Monday – Thursday"
        days={WEEKDAY_DAYS}
        periods={weekdayPeriods}
        entries={entries}
        highlightedSlots={highlightedSlots}
        onEmptyClick={onEmptyClick}
        onEntryClick={onEntryClick}
      />
      <ScheduleTable
        title="Friday Schedule"
        subtitle="Friday"
        days={FRIDAY_DAYS}
        periods={fridayPeriods}
        entries={entries}
        highlightedSlots={highlightedSlots}
        onEmptyClick={onEmptyClick}
        onEntryClick={onEntryClick}
      />
    </div>
  );
});

export default ClassView;
