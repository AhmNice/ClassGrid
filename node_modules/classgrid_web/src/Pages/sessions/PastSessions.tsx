import { useEffect, useId, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, RotateCw, Search } from "lucide-react";
import { Link } from "react-router-dom";
import MainLayout from "../../layout/MainLayout";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useAuthStore } from "../../store/auth.store";
import type { IAcademicSession } from "../../interface/AcademicSession.interface";
import { formatRange, startOfDay, toDate, weeksBetween } from "../../utils/sessionUtils";
import { cx, FOCUS_RING } from "../../utils/authUi";

const TH = "px-space-md py-space-sm text-left text-xs font-medium";
const TD = "px-space-md py-space-sm align-middle";

const PastSessions = () => {
  const searchId = useId();
  const schoolId = useAuthStore((state) => state.user?.schoolId);
  const sessions = useAcademicSessionStore((state) => state.sessions);
  const getSessions = useAcademicSessionStore((state) => state.getSessions);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!schoolId) {
      setLoading(false);
      setError("Could not identify your school. Please sign in again.");
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    getSessions().then((result) => {
      if (!active) return;
      if (!result.success) {
        setError(result.message || "Could not load past sessions.");
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [getSessions, reloadKey, schoolId]);

  const pastSessions = useMemo(() => {
    const today = startOfDay(new Date());
    return sessions
      .filter((session) => {
        const endDate = toDate(session.endDate);
        return !session.isCurrent && endDate && startOfDay(endDate) < today;
      })
      .sort((a, b) => {
        const aEnd = toDate(a.endDate)?.getTime() ?? 0;
        const bEnd = toDate(b.endDate)?.getTime() ?? 0;
        return bEnd - aEnd;
      });
  }, [sessions]);

  const visibleSessions = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return pastSessions;
    return pastSessions.filter((session) =>
      session.name.toLocaleLowerCase().includes(needle),
    );
  }, [pastSessions, query]);

  return (
    <MainLayout>
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-space-lg">
        <header className="flex flex-col gap-space-md">
          <Link
            to="/sessions"
            className={cx(
              "inline-flex w-fit items-center gap-space-xs rounded-sm text-sm text-on-surface-variant transition-colors hover:text-on-surface motion-reduce:transition-none",
              FOCUS_RING,
            )}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to sessions &amp; terms
          </Link>

          <div className="flex flex-col gap-space-md sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-heading text-2xl font-bold text-on-surface">
                Past sessions
              </h1>
              <p className="mt-space-xs max-w-prose text-sm text-on-surface-variant">
                Review completed academic years, their terms, and session dates.
              </p>
            </div>

            {!loading && !error && pastSessions.length > 0 && (
              <div className="relative sm:w-72">
                <label htmlFor={searchId} className="sr-only">
                  Filter past sessions by name
                </label>
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-space-md top-1/2 -translate-y-1/2 text-on-surface-variant"
                />
                <input
                  id={searchId}
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter by name…"
                  autoComplete="off"
                  className="w-full rounded-sm border border-(--input-border) bg-(--input-bg) py-space-sm pl-9 pr-space-md text-sm text-on-surface placeholder:text-on-surface-variant/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            )}
          </div>
        </header>

        {loading ? (
          <div
            role="status"
            aria-busy="true"
            className="flex flex-col gap-space-sm rounded-sm border border-outline-variant bg-surface p-space-lg"
          >
            <span className="sr-only">Loading past sessions…</span>
            <div className="skeleton h-5 w-48" />
            <div className="skeleton h-12 w-full" />
            <div className="skeleton h-12 w-full" />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-space-md rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className={cx(
                "inline-flex cursor-pointer items-center gap-space-xs rounded-sm px-space-sm py-space-xs font-medium hover:underline",
                FOCUS_RING,
              )}
            >
              <RotateCw size={14} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : visibleSessions.length > 0 ? (
          <div className="overflow-x-auto rounded-sm border border-outline-variant/40 bg-surface">
            <table className="w-full min-w-176 border-collapse text-sm">
              <caption className="sr-only">Past academic sessions</caption>
              <thead className="bg-surface-container text-on-surface-variant">
                <tr>
                  <th scope="col" className={TH}>
                    Session
                  </th>
                  <th scope="col" className={TH}>
                    Dates
                  </th>
                  <th scope="col" className={TH}>
                    Duration
                  </th>
                  <th scope="col" className={TH}>
                    Terms
                  </th>
                  <th scope="col" className={`${TH} text-right`}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {visibleSessions.map((session: IAcademicSession) => {
                  const startDate = toDate(session.startDate);
                  const endDate = toDate(session.endDate);
                  const termCount = session.terms?.length ?? 0;
                  return (
                    <tr
                      key={session.id}
                      className="transition-colors hover:bg-surface-container-low motion-reduce:transition-none"
                    >
                      <th
                        scope="row"
                        className={`${TD} text-left font-medium text-on-surface`}
                      >
                        {session.name}
                      </th>
                      <td className={`${TD} whitespace-nowrap font-mono text-on-surface-variant`}>
                        {formatRange(session.startDate, session.endDate)}
                      </td>
                      <td className={`${TD} whitespace-nowrap text-on-surface`}>
                        {startDate && endDate
                          ? `${weeksBetween(startDate, endDate)} weeks`
                          : "Not set"}
                      </td>
                      <td className={`${TD} whitespace-nowrap text-on-surface`}>
                        {termCount === 0
                          ? "None"
                          : `${termCount} ${termCount === 1 ? "term" : "terms"}`}
                      </td>
                      <td className={`${TD} text-right`}>
                        <Link
                          to={`/sessions/${session.id}`}
                          aria-label={`View ${session.name} session`}
                          className={cx(
                            "inline-flex rounded-sm border border-outline-variant px-space-md py-space-xs font-medium text-on-surface transition-colors hover:bg-surface-container motion-reduce:transition-none",
                            FOCUS_RING,
                          )}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            role="status"
            className="flex flex-col items-center gap-space-sm rounded-sm border border-dashed border-outline-variant p-space-xl text-center"
          >
            <CalendarDays
              size={28}
              strokeWidth={1.75}
              aria-hidden="true"
              className="text-on-surface-variant"
            />
            <p className="text-sm text-on-surface-variant">
              {pastSessions.length === 0
                ? "No past sessions yet. Sessions appear here after their end date has passed."
                : `No sessions match “${query.trim()}”.`}
            </p>
          </div>
        )}
      </section>
    </MainLayout>
  );
};

export default PastSessions;
