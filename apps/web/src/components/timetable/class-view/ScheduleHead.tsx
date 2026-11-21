import type { Column } from "./columns";
import { BreakHeaderCell } from "./BreakCells";

const ScheduleHead = ({ columns }: { columns: Column[] }) => (
  <thead className="sticky top-0 z-10 bg-surface-container">
    <tr>
      <th
        scope="col"
        className="sticky left-0 z-20 w-24 border-r border-b border-outline-variant/40 bg-surface-container px-space-md py-space-sm text-left text-xs font-medium text-on-surface-variant"
      >
        Day
      </th>

      {columns.flatMap((col) => {
        if (col.kind === "break") {
          return [<BreakHeaderCell key={col.period.id} />];
        }

        return [
          <th
            key={col.period.id}
            scope="col"
            className="border-b border-l border-outline-variant/40 px-space-sm py-space-sm text-center font-mono text-xs font-medium text-on-surface-variant"
          >
            <span className="flex flex-col items-center gap-1">
              <span>P{col.number}</span>
              <span className="font-mono text-xs">{col.period.startTime}</span>
            </span>
          </th>,
          ...(col.breakAfter
            ? [<BreakHeaderCell key={`break-after-${col.period.id}`} />]
            : []),
        ];
      })}
    </tr>
  </thead>
);

export default ScheduleHead;
