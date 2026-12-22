import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, RotateCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import MainLayout from "../../layout/MainLayout";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useAuthStore } from "../../store/auth.store";
import type { ITerm } from "../../interface/AcademicSession.interface";
import {
  formatRange,
  startOfDay,
  toDate,
  weeksBetween,
} from "../../utils/sessionUtils";
import { cx, FOCUS_RING } from "../../utils/authUi";

const TERM_LABELS: Record<ITerm["name"], string> = {
  FIRST: "First term",
  SECOND: "Second term",
  THIRD: "Third term",
};

const SessionDetails = () => {
  const { id } = useParams<{ id: string }>();
  const schoolId = useAuthStore((state) => state.user?.schoolId);
  const sessions = useAcademicSessionStore((state) => state.sessions);
  const getSessions = useAcademicSessionStore((state) => state.getSessions);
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
        setError(result.message || "Could not load this session.");
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [getSessions, reloadKey, schoolId]);

  const session = useMemo(
    () => sessions.find((item) => item.id === id) ?? null,
    [id, sessions],
  );
  const terms = useMemo(
    () =>
      [...(session?.terms ?? [])].sort(
        (a, b) =>
          (toDate(a.startDate)?.getTime() ?? 0) -
          (toDate(b.startDate)?.getTime() ?? 0),
      ),
    [session?.terms],
  );

  const sessionStartDate = toDate(session?.startDate);
  const sessionEndDate = toDate(session?.endDate);
  const past =
    !!session &&
    !session.isCurrent &&
    !!sessionEndDate &&
    startOfDay(sessionEndDate) < startOfDay(new Date());
  const backTo = past
    ? { to: "/sessions/past", label: "Back to past sessions" }
    : { to: "/sessions", label: "Back to sessions & terms" };

  return (
    <MainLayout>
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-space-lg">
        <Link
          to={backTo.to}
          className={cx(
            "inline-flex w-fit items-center gap-space-xs rounded-sm text-sm text-on-surface-variant transition-colors hover:text-on-surface motion-reduce:transition-none",
            FOCUS_RING,
          )}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {backTo.label}
        </Link>

        {loading ? (
          <div
            role="status"
            aria-busy="true"
            className="flex flex-col gap-space-sm rounded-sm border border-outline-variant bg-surface p-space-lg"
          >
            <span className="sr-only">Loading session details…</span>
            <div className="skeleton h-6 w-64" />
            <div className="skeleton h-16 w-full" />
            <div className="skeleton h-28 w-full" />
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
        ) : !session ? (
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
              We couldn’t find that session. It may have been removed.
            </p>
          </div>
        ) : (
          <>
            <header>
              <h1 className="font-heading text-2xl font-bold text-on-surface">
                {session.name} academic session
              </h1>
              <p className="mt-space-xs text-sm text-on-surface-variant">
                {past ? "Completed academic session" : "Academic session"}
              </p>
            </header>

            <dl className="grid gap-space-sm sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-sm border border-outline-variant bg-surface p-space-md">
                <dt className="text-xs text-on-surface-variant">Session dates</dt>
                <dd className="mt-space-xs font-mono text-sm font-medium text-on-surface">
                  {formatRange(session.startDate, session.endDate)}
                </dd>
              </div>
              <div className="rounded-sm border border-outline-variant bg-surface p-space-md">
                <dt className="text-xs text-on-surface-variant">Duration</dt>
                <dd className="mt-space-xs text-sm font-medium text-on-surface">
                  {sessionStartDate && sessionEndDate
                    ? `${weeksBetween(sessionStartDate, sessionEndDate)} weeks`
                    : "Not set"}
                </dd>
              </div>
              <div className="rounded-sm border border-outline-variant bg-surface p-space-md">
                <dt className="text-xs text-on-surface-variant">Terms</dt>
                <dd className="mt-space-xs text-sm font-medium text-on-surface">
                  {terms.length === 0
                    ? "None recorded"
                    : `${terms.length} ${terms.length === 1 ? "term" : "terms"}`}
                </dd>
              </div>
            </dl>

            <section
              aria-labelledby="session-terms-heading"
              className="flex flex-col gap-space-sm"
            >
              <h2
                id="session-terms-heading"
                className="font-heading text-lg font-semibold text-on-surface"
              >
                Terms
              </h2>
              {terms.length > 0 ? (
                <ol className="flex flex-col gap-space-sm">
                  {terms.map((term) => (
                    <li
                      key={term.id}
                      className="rounded-sm border border-outline-variant bg-surface p-space-md"
                    >
                      <h3 className="font-medium text-on-surface">
                        {TERM_LABELS[term.name] ?? term.name}
                      </h3>
                      <dl className="mt-space-sm grid gap-space-sm sm:grid-cols-3">
                        <div>
                          <dt className="text-xs text-on-surface-variant">
                            Instructional period
                          </dt>
                          <dd className="mt-space-xs text-sm text-on-surface">
                            {formatRange(term.startDate, term.endDate)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-on-surface-variant">
                            Mid-term break
                          </dt>
                          <dd className="mt-space-xs text-sm text-on-surface">
                            {formatRange(
                              term.midTermStartDate,
                              term.midTermEndDate,
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-on-surface-variant">
                            Examinations
                          </dt>
                          <dd className="mt-space-xs text-sm text-on-surface">
                            {formatRange(term.examStartDate, term.examEndDate)}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="rounded-sm border border-dashed border-outline-variant p-space-lg text-sm text-on-surface-variant">
                  No terms were recorded for this session.
                </p>
              )}
            </section>
          </>
        )}
      </section>
    </MainLayout>
  );
};

export default SessionDetails;
