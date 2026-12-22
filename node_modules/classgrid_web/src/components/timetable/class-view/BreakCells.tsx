import type { IPeriod } from "../../../interface/period.interface.ts";
import { formatTimeRange } from "./columns";

export const BreakHeaderCell = () => (
  <th
    scope="col"
    className="border-b border-l border-outline-variant/40 bg-surface-container-high/60 px-space-sm py-space-sm text-center text-[10px] font-medium uppercase tracking-wide text-on-surface-variant"
  >
    Break
  </th>
);

interface BreakBodyCellProps {
  period: IPeriod;
  rowSpan: number;
}

export const BreakBodyCell = ({ period, rowSpan }: BreakBodyCellProps) => (
  <td
    rowSpan={rowSpan}
    className="border-l border-outline-variant/40 bg-surface-container-high/40 align-middle"
  >
    <div className="flex h-full flex-col items-center justify-center gap-1 px-space-sm text-center text-xs text-on-surface-variant/60">
      <span className="text-[10px] font-medium uppercase tracking-wider">
        Break
      </span>
      <span className="font-mono text-[10px]">
        {formatTimeRange(period.startTime, period.endTime)}
      </span>
    </div>
  </td>
);
