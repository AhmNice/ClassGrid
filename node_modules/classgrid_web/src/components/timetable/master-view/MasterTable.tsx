import type { DayOfWeek } from "../../../interface/schedule.interface";
import type { IPeriod } from "../../../interface/period.interface";
import { slotKey, type MasterClass, type MasterEntry } from "./types";

export type MasterHandlers = {
  onEntryClick?: (entry: MasterEntry) => void;
  onEmptyClick?: (day: DayOfWeek, period: IPeriod, classArmId: string) => void;
};

type Props = MasterHandlers & {
  title: string;
  days: DayOfWeek[];
  periods: IPeriod[];
  classes: MasterClass[];
  slots: Map<string, MasterEntry>;
};

const CELL = "border-b border-r border-outline-variant/40";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

const MasterTable = ({ title, days, periods, classes, slots, onEntryClick, onEmptyClick }: Props) => (
  <section className="flex flex-col gap-space-sm">
    <h2 className="text-sm font-semibold text-on-surface">{title}</h2>
    <div role="region" aria-label={title} tabIndex={0} className={`max-h-[70vh] overflow-auto rounded-xl border border-outline-variant/40 bg-surface ${FOCUS}`}>
      <table className="w-max min-w-full border-separate border-spacing-0 text-left text-xs">
        <caption className="sr-only">{title}: subjects for every class by day and period</caption>
        <thead>
          <tr>
            <th scope="col" className={`${CELL} sticky left-0 top-0 z-30 w-24 min-w-24 bg-surface-container p-2`}>Day</th>
            <th scope="col" className={`${CELL} sticky left-24 top-0 z-30 w-20 min-w-20 bg-surface-container p-2`}>Class</th>
            {periods.map((p) => (
              <th key={p.id} scope="col" className={`${CELL} sticky top-0 z-20 bg-surface-container p-2 font-medium ${p.kind === "LESSON" ? "min-w-32" : "min-w-14"}`}>
                {p.name}
                <span className="block font-mono font-normal text-on-surface-variant">{p.startTime}–{p.endTime}</span>
              </th>
            ))}
          </tr>
        </thead>
        {days.map((day) => (
          <tbody key={day}>
            {classes.map((cls, row) => (
              <tr key={cls.id}>
                {row === 0 && (
                  <th scope="rowgroup" rowSpan={classes.length} className={`${CELL} sticky left-0 z-10 border-b-2 border-b-outline-variant bg-surface-container-low p-2 align-top font-semibold capitalize`}>
                    {day.toLowerCase()}
                  </th>
                )}
                <th scope="row" className={`${CELL} sticky left-24 z-10 whitespace-nowrap bg-surface p-2 font-medium`}>{cls.label}</th>
                {periods.map((period) => {
                  if (period.kind !== "LESSON") {
                    return row === 0 ? (
                      <td key={period.id} rowSpan={classes.length} className={`${CELL} bg-surface-container-low p-1 text-center text-on-surface-variant`}>
                        {period.name}
                      </td>
                    ) : null;
                  }
                  const entry = slots.get(slotKey(day, cls.id, period.id));
                  if (!entry) {
                    return (
                      <td key={period.id} className={`${CELL} h-12 p-0 text-center text-on-surface-variant`}>
                        {onEmptyClick ? (
                          <button type="button" aria-label={`Add lesson: ${cls.label}, ${day.toLowerCase()}, ${period.name}`} onClick={() => onEmptyClick(day, period, cls.id)} className={`size-full min-h-12 hover:bg-surface-container ${FOCUS}`}>+</button>
                        ) : "—"}
                      </td>
                    );
                  }
                  const { subject, teacher } = entry.assignment;
                  const content = (
                    <>
                      <span className="block font-medium text-on-surface">{subject.name}</span>
                      <span className="block text-on-surface-variant">{teacher.title} {teacher.lastName}</span>
                    </>
                  );
                  return (
                    <td key={period.id} className={`${CELL} p-0 align-top`}>
                      {onEntryClick ? (
                        <button type="button" onClick={() => onEntryClick(entry)} className={`size-full p-2 text-left hover:bg-surface-container ${FOCUS}`}>{content}</button>
                      ) : (
                        <div className="p-2">{content}</div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  </section>
);

export default MasterTable;
