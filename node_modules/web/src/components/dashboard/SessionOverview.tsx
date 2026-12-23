import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import type { ITimetableListItem } from "../../interface/timetable.interface";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import TimetableSummary from "./TimetableSummary";

type SessionState = ReturnType<typeof useAcademicSessionStore.getState>;

type Props = {
  session: SessionState["currentSession"];
  loading: SessionState["loading"];
  error: SessionState["error"];
  timetables: ITimetableListItem[];
};

const statusLabel: Record<ITimetableListItem["status"], string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

const SessionOverview = ({ session, loading, error, timetables }: Props) => {
  if (error && !session && !loading) {
    return (
      <section role="alert" className="border border-error/30 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
        Academic session unavailable: {error}
      </section>
    );
  }

  if (loading && !session) {
    return (
      <div aria-label="Loading academic overview" aria-busy="true" className="space-y-3">
        <div className="skeleton h-36 w-full" />
        <div className="skeleton h-24 w-full" />
      </div>
    );
  }

  if (!session) {
    return (
      <section className="flex flex-col gap-4 border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-foreground">Set up your academic cycle</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">Add a current session and its terms to organize timetable planning.</p>
        </div>
        <Link to="/sessions" className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-3 text-sm font-medium text-on-primary hover:bg-primary-hover">
          Manage sessions <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </section>
    );
  }

  const progress = session.totalWeeks > 0
    ? Math.min(100, Math.max(0, (session.currentWeek / session.totalWeeks) * 100))
    : 0;
  const primary =
    timetables.find((item) => item.status === "PUBLISHED") ??
    timetables.find((item) => item.status === "DRAFT");
  const published = primary?.status === "PUBLISHED";

  return (
    <section aria-labelledby="current-cycle-heading" className="overflow-hidden border border-border bg-surface">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />Current academic session
            </span>
            {session.termLabel && <span className="border-l border-border pl-3 text-xs text-muted">{session.termLabel}</span>}
          </div>
          <h2 id="current-cycle-heading" className="mt-3 text-xl font-semibold tracking-[-0.025em] text-foreground sm:text-2xl">{session.sessionName}</h2>
          <p className="mt-1 text-sm text-muted">{session.dateRange}</p>
          <div className="mt-7 max-w-xl">
            <div className="flex items-center justify-between gap-4 text-xs">
              <span className="font-medium text-foreground">Academic year progress</span>
              <span className="num text-muted">Week {session.currentWeek} of {session.totalWeeks}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container-high" role="progressbar" aria-label="Academic year progress" aria-valuemin={0} aria-valuemax={session.totalWeeks} aria-valuenow={Math.min(session.currentWeek, session.totalWeeks)}>
              <div className="h-full rounded-full bg-primary-accent transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 border-t border-border bg-surface-container-low lg:grid-cols-1 lg:border-l lg:border-t-0">
          <div className="flex items-start gap-3 border-b border-r border-border p-4 sm:p-5 lg:border-r-0">
            <CalendarDays size={17} className="mt-0.5 text-muted" aria-hidden="true" />
            <div><p className="text-xs text-muted">Instructional weeks</p><p className="num mt-1 text-lg font-semibold text-foreground">{session.instructionalWeeks}</p></div>
          </div>
          <div className="flex items-start gap-3 border-b border-border p-4 sm:p-5">
            <Clock3 size={17} className="mt-0.5 text-muted" aria-hidden="true" />
            <div><p className="text-xs text-muted">Terms in session</p><p className="num mt-1 text-lg font-semibold text-foreground">{session.termCount}</p></div>
          </div>
          <div className="col-span-2 flex items-center justify-between gap-3 px-4 py-3 lg:col-span-1 lg:px-5">
            <span className="text-xs text-muted">Timetable status</span>
            {primary ? (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium ${published ? "bg-success-container text-on-success-container" : "bg-warning-container text-on-warning-container"}`}>
                <span aria-hidden="true" className={`size-1.5 rounded-full ${published ? "bg-success" : "bg-warning"}`} />
                {statusLabel[primary.status]}
              </span>
            ) : (
              <span className="text-xs text-muted">Not started</span>
            )}
          </div>
        </div>
      </div>
      <TimetableSummary timetable={primary} />
    </section>
  );
};

export default SessionOverview;
