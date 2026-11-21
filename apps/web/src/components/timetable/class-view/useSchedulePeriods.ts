import { useEffect, useMemo } from "react";
import { usePeriodStore } from "../../../store/period.store.ts";
import type { IPeriod } from "../../../interface/period.interface.ts";

export const useSchedulePeriods = () => {
  const periods = usePeriodStore((s) => s.periods);
  const getPeriods = usePeriodStore((s) => s.getPeriods);
  const loading = usePeriodStore((s) => s.loading);

  useEffect(() => {
    if (periods.length === 0) getPeriods();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Period.periodSchedule.name: "WEEKDAY_SCHEDULE" | "FRIDAY_SCHEDULE"
  const { weekdayPeriods, fridayPeriods } = useMemo(() => {
    const weekday: IPeriod[] = [];
    const friday: IPeriod[] = [];
    for (const p of periods) {
      // Adjust the field name if your `IPeriod` calls it something else.
      if (p.periodScheduleName === "FRIDAY_SCHEDULE") friday.push(p);
      else weekday.push(p); // WEEKDAY_SCHEDULE, or any unrecognized default
    }
    return { weekdayPeriods: weekday, fridayPeriods: friday };
  }, [periods]);

  return {
    weekdayPeriods,
    fridayPeriods,
    showSkeleton: loading && periods.length === 0,
  };
};
