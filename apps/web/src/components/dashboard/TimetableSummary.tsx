import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { ITimetableListItem } from "../../interface/timetable.interface";
import { timetableHref } from "./utils";

const TimetableSummary = ({ timetable }: { timetable?: ITimetableListItem }) => {
  if (!timetable) {
    return (
      <div className="border-t border-border px-5 py-4 text-sm text-muted sm:px-7">
        No timetable has been created for this session yet.{" "}
        <Link className="font-medium text-primary-accent hover:underline" to="/timetables">Create one</Link>
      </div>
    );
  }

  return (
    <Link to={timetableHref(timetable)} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 transition-colors hover:bg-surface-container-low sm:px-7">
      <span>
        <span className="block text-xs text-muted">{timetable.status === "PUBLISHED" ? "Active timetable" : "Current timetable draft"}</span>
        <span className="mt-1 block text-sm font-semibold text-foreground">
          {timetable.name} <span className="font-normal text-muted">· v{timetable.version} · {timetable.entriesCount} entries</span>
        </span>
      </span>
      <span className="inline-flex items-center gap-2 text-xs font-medium text-primary-accent">
        {timetable.status === "DRAFT" ? "Continue editing" : "Open timetable"}
        <ArrowRight size={14} aria-hidden="true" />
      </span>
    </Link>
  );
};

export default TimetableSummary;
