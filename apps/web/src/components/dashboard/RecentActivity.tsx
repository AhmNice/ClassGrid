import { CheckCircle2, Clock3 } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import type { ITimetableListItem } from "../../interface/timetable.interface";
import SectionHeading from "./SectionHeading";
import { dateValue, timetableHref } from "./utils";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

const toActivity = (timetables: ITimetableListItem[]) =>
  timetables
    .flatMap((item) => [
      ...(item.publishedAt ? [{ item, action: "Published", date: dateValue(item.publishedAt) }] : []),
      { item, action: item.status === "DRAFT" ? "Draft updated" : "Timetable created", date: dateValue(item.updatedAt ?? item.createdAt) },
    ])
    .flatMap(({ date, ...event }) => (date ? [{ ...event, date }] : []))
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 5);

const RecentActivity = ({ timetables }: { timetables: ITimetableListItem[] }) => {
  const activity = useMemo(() => toActivity(timetables), [timetables]);

  return (
    <section aria-labelledby="activity-heading">
      <SectionHeading id="activity-heading" title="Recent timetable activity" description="Latest recorded timetable updates." />
      {activity.length ? (
        <ol className="divide-y divide-border">
          {activity.map(({ item, action, date }, index) => (
            <li key={`${item.id}-${action}-${index}`} className="flex gap-3 py-3.5">
              <span className={`mt-0.5 grid size-7 shrink-0 place-items-center ${action === "Published" ? "bg-success-container text-on-success-container" : "bg-surface-container text-muted"}`}>
                {action === "Published" ? <CheckCircle2 size={14} aria-hidden="true" /> : <Clock3 size={14} aria-hidden="true" />}
              </span>
              <div className="min-w-0">
                <p className="text-xs text-muted">{action}</p>
                <Link to={timetableHref(item)} className="mt-0.5 block truncate text-sm font-medium text-foreground hover:text-primary-accent">{item.name}</Link>
                <time className="mt-1 block text-xs text-muted" dateTime={date.toISOString()}>{dateFormat.format(date)}</time>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-5 text-sm text-muted">Timetable activity will appear here after a timetable is created.</p>
      )}
    </section>
  );
};

export default RecentActivity;
