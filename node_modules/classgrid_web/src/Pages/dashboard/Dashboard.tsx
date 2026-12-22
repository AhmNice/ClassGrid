import { ArrowRight, CalendarDays, CircleAlert, Clock3, Plus } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../../layout/MainLayout";
import { useAcademicSessionStore } from "../../store/academic-session.store";

const Dashboard = () => {
  const currentSession = useAcademicSessionStore((state) => state.currentSession);
  const loading = useAcademicSessionStore((state) => state.loading);
  const error = useAcademicSessionStore((state) => state.error);
  const getCurrentSession = useAcademicSessionStore(
    (state) => state.getCurrentSession,
  );

  useEffect(() => {
    void getCurrentSession();
  }, [getCurrentSession]);

  const progress = currentSession && currentSession.totalWeeks > 0
    ? Math.min(100, Math.max(0, (currentSession.currentWeek / currentSession.totalWeeks) * 100))
    : 0;

  return (
    <MainLayout>
      <div className="space-y-8">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] text-primary-accent uppercase">
              School operations
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-[1.75rem]">
              Academic overview
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-muted">
              Your current academic cycle and the work that keeps scheduling on track.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/timetables"
              className="inline-flex h-9 items-center gap-2 rounded-control border border-border-strong bg-surface px-3 text-sm font-medium text-foreground transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
            >
              View timetables <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link
              to="/generator"
              className="inline-flex h-9 items-center gap-2 rounded-control bg-primary px-3 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
            >
              <Plus size={15} aria-hidden="true" /> Generate timetable
            </Link>
          </div>
        </header>

        {error && !currentSession && !loading ? (
          <section
            role="alert"
            className="flex items-start gap-3 border border-error/30 bg-error-container/50 px-4 py-3 text-on-error-container"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold">Academic session unavailable</h2>
              <p className="mt-0.5 text-sm">{error}</p>
            </div>
          </section>
        ) : loading && !currentSession ? (
          <div aria-label="Loading academic overview" className="space-y-3" aria-busy="true">
            <div className="skeleton h-36 w-full" />
            <div className="skeleton h-24 w-full" />
          </div>
        ) : currentSession ? (
          <section aria-labelledby="current-cycle-heading" className="overflow-hidden border border-border bg-surface">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_19rem]">
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
                    Current academic session
                  </span>
                  {currentSession.termLabel && (
                    <span className="border-l border-border pl-3 text-xs text-muted">
                      {currentSession.termLabel}
                    </span>
                  )}
                </div>
                <h2
                  id="current-cycle-heading"
                  className="mt-3 text-xl font-semibold tracking-[-0.025em] text-foreground sm:text-2xl"
                >
                  {currentSession.sessionName}
                </h2>
                <p className="mt-1 text-sm text-muted">{currentSession.dateRange}</p>

                <div className="mt-7 max-w-xl">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-foreground">Academic year progress</span>
                    <span className="num text-muted">
                      Week {currentSession.currentWeek} of {currentSession.totalWeeks}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-container-high"
                    role="progressbar"
                    aria-label="Academic year progress"
                    aria-valuemin={0}
                    aria-valuemax={currentSession.totalWeeks}
                    aria-valuenow={Math.min(currentSession.currentWeek, currentSession.totalWeeks)}
                  >
                    <div
                      className="h-full rounded-full bg-primary-accent transition-[width] duration-300 motion-reduce:transition-none"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 border-t border-border bg-surface-container-low lg:grid-cols-1 lg:border-l lg:border-t-0">
                <div className="flex items-start gap-3 border-b border-r border-border p-4 sm:p-5 lg:border-r-0">
                  <CalendarDays size={17} className="mt-0.5 text-muted" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-muted">Instructional weeks</p>
                    <p className="num mt-1 text-lg font-semibold text-foreground">
                      {currentSession.instructionalWeeks}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 border-b border-border p-4 sm:p-5">
                  <Clock3 size={17} className="mt-0.5 text-muted" aria-hidden="true" />
                  <div>
                    <p className="text-xs text-muted">Terms in session</p>
                    <p className="num mt-1 text-lg font-semibold text-foreground">
                      {currentSession.termCount}
                    </p>
                  </div>
                </div>
                {currentSession.clashes > 0 && (
                  <div className="col-span-2 flex items-center justify-between gap-3 px-4 py-3 lg:col-span-1 lg:px-5">
                    <span className="flex items-center gap-2 text-xs text-muted">
                      <CircleAlert size={15} className="text-warning" aria-hidden="true" />
                      Scheduling conflicts
                    </span>
                    <span className="num text-sm font-semibold text-foreground">
                      {currentSession.clashes}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="flex flex-col gap-4 border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2 className="text-base font-semibold text-foreground">Set up your academic cycle</h2>
              <p className="mt-1 max-w-xl text-sm text-muted">
                Add a current session and its terms to organize timetable planning.
              </p>
            </div>
            <Link
              to="/sessions"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-3 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none"
            >
              Manage sessions <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>
        )}

        <section aria-labelledby="operations-heading">
          <div className="flex items-end justify-between border-b border-border pb-3">
            <div>
              <h2 id="operations-heading" className="text-sm font-semibold text-foreground">
                Academic operations
              </h2>
              <p className="mt-1 text-xs text-muted">Continue with a core scheduling area.</p>
            </div>
          </div>
          <div className="divide-y divide-border">
            <Link
              to="/sessions"
              className="group flex items-center justify-between gap-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              <span>
                <span className="block text-sm font-medium text-foreground">Sessions &amp; terms</span>
                <span className="mt-1 block text-xs text-muted">Manage the school calendar and active term.</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none" aria-hidden="true" />
            </Link>
            <Link
              to="/timetable-editor"
              className="group flex items-center justify-between gap-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none"
            >
              <span>
                <span className="block text-sm font-medium text-foreground">Timetable editor</span>
                <span className="mt-1 block text-xs text-muted">Review and adjust the school schedule.</span>
              </span>
              <ArrowRight size={16} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </MainLayout>
  );
};

export default Dashboard;
