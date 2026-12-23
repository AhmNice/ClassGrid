import { Search, X } from "lucide-react";
import type { TimetableStatus } from "../../interface/timetable.interface";

export type StatusFilter = "ALL" | TimetableStatus;

const OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];

type Props = {
  search: string;
  status: StatusFilter;
  counts: Record<StatusFilter, number>;
  onSearch: (value: string) => void;
  onStatus: (value: StatusFilter) => void;
};

const TimetableToolbar = ({ search, status, counts, onSearch, onStatus }: Props) => (
  <div className="flex flex-col gap-space-sm lg:flex-row lg:items-center lg:justify-between">
    <div className="relative w-full lg:max-w-sm">
      <label htmlFor="timetable-search" className="sr-only">Search timetables by name or version</label>
      <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
      <input
        id="timetable-search"
        type="text"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onSearch("")}
        placeholder="Search by name or version (v2)"
        className="h-9 w-full rounded-control border border-outline-variant bg-surface pl-9 pr-9 text-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {search && (
        <button type="button" aria-label="Clear search" onClick={() => onSearch("")} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-control p-1.5 text-on-surface-variant hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>

    <fieldset className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-outline-variant/40 bg-surface-container-low p-1">
      <legend className="sr-only">Filter by status</legend>
      {OPTIONS.map(({ value, label }) => (
        <label key={value} className="cursor-pointer">
          <input type="radio" name="timetable-status" value={value} checked={status === value} onChange={() => onStatus(value)} className="peer sr-only" />
          <span className="flex items-center gap-1.5 whitespace-nowrap rounded-control px-3 py-1 text-xs font-medium text-on-surface-variant peer-checked:bg-surface peer-checked:text-on-surface peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
            {label}
            <span className="font-mono tabular-nums opacity-70">{counts[value]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  </div>
);

export default TimetableToolbar;
