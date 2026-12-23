import { memo, useMemo } from "react";
import { useSchedulePeriods } from "../class-view/useSchedulePeriods";
import ClassViewSkeleton from "../class-view/ClassViewSkeleton";
import MasterTable, { type MasterHandlers } from "./MasterTable";
import { slotKey, type MasterClass, type MasterEntry } from "./types";
import type { DayOfWeek } from "../../../interface/schedule.interface.ts";

const WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY"] as DayOfWeek[];
const FRIDAY = ["FRIDAY"] as DayOfWeek[];

type Props = MasterHandlers & {
  entries: MasterEntry[];
  /** Pass every class arm so classes with no lessons still get a row. */
  classes?: MasterClass[];
};

const MasterView = memo(function MasterView({
  entries,
  classes,
  ...handlers
}: Props) {
  const { weekdayPeriods, fridayPeriods, showSkeleton } = useSchedulePeriods();

  const slots = useMemo(
    () =>
      new Map(
        entries.map((e) => [slotKey(e.dayOfWeek, e.classArmId, e.periodId), e]),
      ),
    [entries],
  );

  const rows = useMemo(() => {
    if (classes) return classes;
    const found = new Map<string, MasterClass>();
    for (const {
      assignment: { classArm },
    } of entries) {
      found.set(classArm.id, {
        id: classArm.id,
        label: `${classArm.classLevel.name}${classArm.name}`,
      });
    }
    return [...found.values()].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { numeric: true }),
    );
  }, [entries, classes]);

  if (showSkeleton) return <ClassViewSkeleton />;
  if (rows.length === 0) {
    return (
      <p
        role="status"
        className="p-space-xl text-center text-sm text-on-surface-variant"
      >
        No lessons scheduled yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-space-lg">
      <MasterTable
        title="Monday – Thursday"
        days={WEEKDAYS}
        periods={weekdayPeriods}
        classes={rows}
        slots={slots}
        {...handlers}
      />
      <MasterTable
        title="Friday"
        days={FRIDAY}
        periods={fridayPeriods}
        classes={rows}
        slots={slots}
        {...handlers}
      />
    </div>
  );
});

export default MasterView;
