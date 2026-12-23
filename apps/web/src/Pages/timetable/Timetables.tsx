import { useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import QueryField from "../../components/timetable/QueryField";
import TimetableToolbar, {
  type StatusFilter,
} from "../../components/timetable/TimetableToolbar";
import TimetableGrid, {
  type TimetableActions,
} from "../../components/timetable/TimetableGrid";
import TimetableEmptyState from "../../components/timetable/TimetableEmptyState";
import CreateTimetableModal from "../../components/modal/CreateTimetable";
import { useAcademicSessionStore } from "../../store/academic-session.store";
import { useTimetableStore } from "../../store/timetable.store";
import type { ITimetableCreate } from "../../interface/timetable.interface";

const BUTTON =
  "inline-flex items-center gap-space-xs rounded-control border border-outline-variant px-space-md py-space-sm text-sm font-medium transition-colors hover:bg-surface-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Timetables = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState({ sessionId: "", termId: "" });
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const sessions = useAcademicSessionStore((s) => s.sessions);
  const getSessions = useAcademicSessionStore((s) => s.getSessions);
  const timeTables = useTimetableStore((s) => s.timeTables);
  const getTimeTables = useTimetableStore((s) => s.getTimeTables);
  const createTimetable = useTimetableStore((s) => s.createTimetable);
  const publishTimetable = useTimetableStore((s) => s.publishTimetable);
  const archiveTimetable = useTimetableStore((s) => s.archiveTimetable);
  const duplicateTimetable = useTimetableStore((s) => s.duplicateTimetable);
  const loading = useTimetableStore((s) => s.loading);
  const error = useTimetableStore((s) => s.error);
  const publishErrors = useTimetableStore((s) => s.publishErrors);
  const resetErrorState = useTimetableStore((s) => s.resetErrorState);

  const hasSelection = query.sessionId !== "" && query.termId !== "";
  const terms = sessions.find((s) => s.id === query.sessionId)?.terms ?? [];

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(getSessions()).finally(() => {
      if (!cancelled) setSessionsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [getSessions]);

  useEffect(() => {
    if (!query.sessionId || !query.termId) return;
    resetErrorState();
    void getTimeTables({ sessionId: query.sessionId, termId: query.termId });
  }, [query.sessionId, query.termId, getTimeTables, resetErrorState]);

  const termItems = useMemo(
    () =>
      hasSelection ? timeTables.filter((t) => t.termId === query.termId) : [],
    [timeTables, hasSelection, query.termId],
  );

  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? termItems.filter((t) =>
          `${t.name} v${t.version}`.toLowerCase().includes(q),
        )
      : termItems;
  }, [termItems, search]);

  const visible =
    status === "ALL" ? searched : searched.filter((t) => t.status === status);
  const count = (value: StatusFilter) =>
    value === "ALL"
      ? searched.length
      : searched.filter((t) => t.status === value).length;
  const counts = {
    ALL: count("ALL"),
    DRAFT: count("DRAFT"),
    PUBLISHED: count("PUBLISHED"),
    ARCHIVED: count("ARCHIVED"),
  };

  const refresh = () => {
    if (hasSelection) void getTimeTables(query);
  };

  const create = () => {
    if (hasSelection) setOpenCreate(true);
    else toast.error("Choose a session and term first.");
  };

  const handleCreate = async (data: ITimetableCreate) => {
    const res = await createTimetable(data);
    if (res.success) {
      setOpenCreate(false);
      refresh();
    }
    return res;
  };

  const actions: TimetableActions = {
    onView: (t) => navigate(`/timetables/${t.id}`),
    onEdit: (t) => navigate(`/timetable-editor/${t.id}/edit`),
    onPublish: async (t) => {
      if ((await publishTimetable(t.id)).success) refresh();
    },
    onArchive: async (t) => {
      if ((await archiveTimetable(t.id)).success) refresh();
    },
    onDuplicate: async (t) => {
      if (duplicatingId) return;
      setDuplicatingId(t.id);
      try {
        if ((await duplicateTimetable(t.id, `${t.name} (Copy)`)).success)
          refresh();
      } finally {
        setDuplicatingId(null);
      }
    },
  };

  const renderResults = () => {
    if (!hasSelection) {
      return (
        <TimetableEmptyState
          title="Select a term"
          description="Choose an academic session and a term to see its timetables."
        />
      );
    }

    return (
      <>
        <TimetableToolbar
          search={search}
          status={status}
          counts={counts}
          onSearch={setSearch}
          onStatus={setStatus}
        />

        <div className="flex items-center justify-between gap-space-sm text-xs text-on-surface-variant">
          <span aria-live="polite">
            {!loading &&
              `Showing ${visible.length} of ${termItems.length} timetables`}
          </span>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className={BUTTON}
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={loading ? "motion-safe:animate-spin" : undefined}
            />
            Refresh
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-space-md rounded-control bg-error-container px-space-lg py-space-md text-sm text-on-error-container"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">{error}</p>
              {publishErrors.length > 0 && (
                <ul className="mt-space-sm list-disc space-y-1 pl-5 text-xs">
                  {publishErrors.map((item, index) => (
                    <li key={`${item.code}-${item.details?.assignmentId ?? index}`}>
                      {item.message}
                      {item.details?.assignmentId && (
                        <span className="ml-1 break-all opacity-80">
                          (Assignment {item.details.assignmentId})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex gap-space-md font-medium">
              <button
                type="button"
                onClick={() => {
                  resetErrorState();
                  refresh();
                }}
                className="underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={resetErrorState}
                className="underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {loading || visible.length > 0 ? (
          <TimetableGrid
            timetables={visible}
            loading={loading}
            actions={actions}
          />
        ) : error && termItems.length === 0 ? null : termItems.length === 0 ? (
          <TimetableEmptyState
            title="No timetables yet"
            description="Nothing has been created for this term."
          >
            <button type="button" onClick={create} className={BUTTON}>
              <Plus size={14} aria-hidden="true" /> Create the first timetable
            </button>
          </TimetableEmptyState>
        ) : (
          <TimetableEmptyState
            title="No matches"
            description="No timetables match your search and status filter."
          >
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("ALL");
              }}
              className={BUTTON}
            >
              Clear filters
            </button>
          </TimetableEmptyState>
        )}
      </>
    );
  };

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-lg">
        <TitleCard
          title="Timetables"
          description="Build and review class timetables by selecting an academic session and term."
          showActionButton
          actionLabel="Create Timetable"
          onButtonClick={create}
          secondaryAction={null}
        />

        {!sessionsLoaded ? (
          <div
            role="status"
            aria-busy="true"
            className="h-20 rounded-xl bg-surface-container motion-safe:animate-pulse"
          >
            <span className="sr-only">Loading sessions…</span>
          </div>
        ) : sessions.length === 0 ? (
          <TimetableEmptyState
            title="No academic sessions"
            description="Timetables belong to a session and term."
          >
            <Link to="/sessions" className={BUTTON}>
              Create a session
            </Link>
          </TimetableEmptyState>
        ) : (
          <>
            <QueryField setQuery={setQuery} sessions={sessions} terms={terms} />
            {renderResults()}
          </>
        )}

        {openCreate && (
          <CreateTimetableModal
            termId={query.termId}
            onClose={() => setOpenCreate(false)}
            onSubmit={handleCreate}
          />
        )}
      </section>
    </MainLayout>
  );
};

export default Timetables;
