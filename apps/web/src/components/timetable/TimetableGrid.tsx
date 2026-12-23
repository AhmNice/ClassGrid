import type { ComponentProps } from "react";
import type { ITimetableListItem } from "../../interface/timetable.interface";
import TimetableCard from "./TimetableCard";

export type TimetableActions = Pick<
  ComponentProps<typeof TimetableCard>,
  "onView" | "onEdit" | "onPublish" | "onArchive" | "onDuplicate"
>;

type Props = {
  timetables: ITimetableListItem[];
  loading: boolean;
  actions: TimetableActions;
};

const TimetableGrid = ({ timetables, loading, actions }: Props) => {
  const skeleton = loading && timetables.length === 0;

  return (
    <div aria-busy={loading}>
      {loading && <span role="status" className="sr-only">Loading timetables…</span>}
      <ul role="list" className={`grid gap-space-md sm:grid-cols-2 xl:grid-cols-3 ${loading && !skeleton ? "opacity-60" : ""}`}>
        {skeleton
          ? Array.from({ length: 3 }, (_, i) => (
              <li key={i} aria-hidden="true" className="h-40 rounded-xl border border-outline-variant/40 bg-surface-container-low motion-safe:animate-pulse" />
            ))
          : timetables.map((timetable) => (
              <li key={timetable.id}>
                <TimetableCard timetable={timetable} mode="manage" {...actions} />
              </li>
            ))}
      </ul>
    </div>
  );
};

export default TimetableGrid;
