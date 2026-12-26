import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ArrowRight, Clock3, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import type { TodayUpcomingLessons as TodayUpcomingLessonsData } from "../../interface/upcoming-lessons.interface";
import { handleRequest, type ApiResponse } from "../../lib/request";
import api from "../../lib/axios";
import UpcomingLessonsTable from "./UpcomingLessonsTable";

const TodayUpcomingLessons = () => {
  const [data, setData] = useState<TodayUpcomingLessonsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    let requestError: string | null = null;

    const result = await handleRequest<TodayUpcomingLessonsData>({
      request: () =>
        api.get<ApiResponse<TodayUpcomingLessonsData>>(
          "/timetables/upcoming-lessons",
        ),
      onError: (request) => {
        requestError =
          request.response?.data?.message ?? request.message ?? null;
      },
      showToast: false,
    });

    if (result.success && result.data.data) {
      setData(result.data.data);
      setError(null);
    } else {
      setError(requestError ?? "Could not load today's upcoming lessons.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!data?.nextRefreshAt) return;
    const delay = Math.max(0, Date.parse(data.nextRefreshAt) - Date.now());
    const timer = window.setTimeout(() => void load(), delay);
    return () => window.clearTimeout(timer);
  }, [data, load]);

  return (
    <section
      aria-labelledby="upcoming-lessons-heading"
      aria-busy={loading}
      className="border border-border bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <div className="flex items-center gap-2 text-primary-accent">
            <Clock3 size={15} aria-hidden="true" />
            <span className="text-[0.6875rem] font-semibold tracking-[0.12em] uppercase">
              School day
            </span>
          </div>
          <h2
            id="upcoming-lessons-heading"
            className="mt-1 text-base font-semibold text-foreground"
          >
            Today’s Upcoming Lessons
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            The next four lessons for each class arm.
          </p>
        </div>
        {data && (
          <time
            className="text-xs text-muted"
            dateTime={data.generatedAt}
            title={`School time zone: ${data.timeZone}`}
          >
            Updated{" "}
            {new Intl.DateTimeFormat(undefined, {
              hour: "numeric",
              minute: "2-digit",
              timeZone: data.timeZone,
            }).format(new Date(data.generatedAt))}
          </time>
        )}
      </div>

      <div className="p-4 sm:p-5">
        {loading && !data ? (
          <div role="status" className="space-y-3" aria-label="Loading lessons">
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        ) : error ? (
          <div
            className="flex flex-wrap items-center justify-between gap-3"
            role="alert"
          >
            <p className="text-sm text-on-error-container">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex h-9 items-center gap-2 border border-border-strong bg-surface px-3 text-xs font-medium text-foreground hover:bg-surface-container disabled:opacity-60"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : data?.status === "NO_PUBLISHED_TIMETABLE" ? (
          <EmptyState
            title="No published timetable for the current term"
            description="Publish a timetable to see today’s lessons here."
            action={
              <Link
                to="/timetables"
                className="inline-flex items-center gap-1.5 font-medium text-primary-accent hover:underline"
              >
                View timetables <ArrowRight size={14} aria-hidden="true" />
              </Link>
            }
          />
        ) : data?.status === "NO_SCHOOL_DAY" ? (
          <EmptyState
            title="No lessons scheduled today"
            description="Today is not included in the school’s configured working days."
          />
        ) : data?.status === "NO_LESSONS_TODAY" ||
          data?.classArms.length === 0 ? (
          <EmptyState
            title="No lessons scheduled today"
            description="The published timetable has no lessons on today’s schedule."
          />
        ) : (
          data && <UpcomingLessonsTable classArms={data.classArms} />
        )}
      </div>
    </section>
  );
};

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export default TodayUpcomingLessons;
