import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  RotateCw,
} from "lucide-react";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import api from "../../lib/axios";
import { cx } from "../../utils/authUi";
import type {
  ITimetableGenerationHistoryItem,
  ITimetableGenerationHistoryMeta,
} from "../../interface/TimetableGeneration.interface";

const PAGE_SIZE = 20;
const POLL_INTERVAL_MS = 2_000;

const formatDate = (value: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const formatDuration = (milliseconds: number | null) => {
  if (milliseconds === null) return "—";
  if (milliseconds < 1_000) return `${milliseconds} ms`;
  const seconds = milliseconds / 1_000;
  return seconds < 60
    ? `${seconds.toFixed(1)} sec`
    : `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} sec`;
};

const statusStyles: Record<
  ITimetableGenerationHistoryItem["status"],
  { label: string; className: string; icon: typeof Clock3 }
> = {
  PENDING: {
    label: "Queued",
    className: "bg-surface-container text-on-surface-variant",
    icon: Clock3,
  },
  RUNNING: {
    label: "Generating",
    className: "bg-info-container text-on-info-container",
    icon: Loader2,
  },
  SUCCEEDED: {
    label: "Completed",
    className: "bg-success-container text-on-success-container",
    icon: CheckCircle2,
  },
  FAILED: {
    label: "Failed",
    className: "bg-error-container text-on-error-container",
    icon: AlertCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-surface-container text-on-surface-variant",
    icon: AlertCircle,
  },
};

const GeneratorPrevious = () => {
  const [runs, setRuns] = useState<ITimetableGenerationHistoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<ITimetableGenerationHistoryMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const loadHistory = async () => {
      try {
        const response = await api.get<{
          success: boolean;
          data?: ITimetableGenerationHistoryItem[];
          meta?: ITimetableGenerationHistoryMeta;
          message?: string;
        }>("/timetables/generations", {
          params: { page, limit: PAGE_SIZE },
        });
        if (!active) return;
        if (!response.data.data || !response.data.meta) {
          throw new Error("Generation history response was incomplete.");
        }

        setRuns(response.data.data);
        setMeta(response.data.meta);
        setError(null);
        setLoading(false);

        if (
          response.data.data.some(
            (run) => run.status === "PENDING" || run.status === "RUNNING",
          )
        ) {
          timer = setTimeout(loadHistory, POLL_INTERVAL_MS);
        }
      } catch (requestError) {
        if (!active) return;
        const message =
          (requestError as { response?: { data?: { message?: string } } })
            ?.response?.data?.message ??
          (requestError instanceof Error
            ? requestError.message
            : "Could not load generation history.");
        setError(message);
        setLoading(false);
      }
    };

    setLoading(true);
    void loadHistory();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, reloadKey]);

  return (
    <MainLayout>
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-space-lg">
        <TitleCard
          title="Previous generations"
          description="Review past timetable generation requests and open completed drafts."
          secondaryAction={{ label: "Generate timetable", to: "/generate" }}
          showActionButton={false}
        />

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-space-md rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex cursor-pointer items-center gap-space-xs rounded-sm px-space-sm py-space-xs font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCw size={14} aria-hidden="true" />
              Retry
            </button>
          </div>
        )}

        <section
          aria-label="Generation runs"
          className="overflow-hidden rounded-sm border border-outline-variant bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-space-md border-b border-outline-variant px-space-lg py-space-md">
            <div>
              <h2 className="text-sm font-semibold text-on-surface">
                Generation runs
              </h2>
              <p className="mt-space-xs text-xs text-on-surface-variant">
                {meta.total} {meta.total === 1 ? "run" : "runs"} total
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-space-xs rounded-sm border border-outline-variant px-space-md py-space-sm text-sm font-medium text-on-surface transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCw
                size={14}
                className={cx(loading && "animate-spin motion-reduce:animate-none")}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          {loading && runs.length === 0 ? (
            <p
              role="status"
              aria-busy="true"
              className="p-space-xl text-center text-sm text-on-surface-variant"
            >
              Loading generation history…
            </p>
          ) : error && runs.length === 0 ? (
            <p className="p-space-xl text-center text-sm text-on-surface-variant">
              Generation history could not be displayed.
            </p>
          ) : !error && runs.length === 0 ? (
            <div className="flex flex-col items-center gap-space-sm px-space-lg py-space-xl text-center">
              <Clock3
                size={22}
                className="text-on-surface-variant"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-on-surface">
                No generation runs yet
              </p>
              <p className="text-sm text-on-surface-variant">
                Your timetable generation requests will appear here.
              </p>
              <Link
                to="/generate"
                className="mt-space-sm rounded-sm bg-primary px-space-md py-space-sm text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Generate a timetable
              </Link>
            </div>
          ) : (
            <>
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="Generation runs table"
                tabIndex={0}
              >
                <table className="w-full min-w-[48rem] text-left text-sm">
                  <caption className="sr-only">
                    Previous timetable generation requests
                  </caption>
                  <thead className="bg-surface-container-low text-xs text-on-surface-variant">
                    <tr>
                      <th
                        scope="col"
                        className="px-space-lg py-space-md font-medium"
                      >
                        Timetable
                      </th>
                      <th
                        scope="col"
                        className="px-space-md py-space-md font-medium"
                      >
                        Term
                      </th>
                      <th
                        scope="col"
                        className="px-space-md py-space-md font-medium"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-space-md py-space-md font-medium"
                      >
                        Requested
                      </th>
                      <th
                        scope="col"
                        className="px-space-lg py-space-md text-right font-medium"
                      >
                        Runtime
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {runs.map((run) => {
                      const status = statusStyles[run.status];
                      const StatusIcon = status.icon;
                      return (
                        <tr key={run.id}>
                          <td className="max-w-64 px-space-lg py-space-md">
                            {run.status === "SUCCEEDED" && run.timetableId ? (
                              <Link
                                to={`/timetables/${run.timetableId}`}
                                className="font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                {run.requestedName ?? "Generated timetable"}
                              </Link>
                            ) : (
                              <span className="font-medium text-on-surface">
                                {run.requestedName ?? "Untitled generation"}
                              </span>
                            )}
                            {run.error && (
                              <p className="mt-space-xs max-w-xs text-xs text-error">
                                {run.error}
                              </p>
                            )}
                          </td>
                          <td className="px-space-md py-space-md text-on-surface-variant">
                            {run.termName?.toLowerCase() ?? "Term unavailable"}
                          </td>
                          <td className="px-space-md py-space-md">
                            <span
                              className={cx(
                                "inline-flex items-center gap-space-xs rounded-sm px-space-sm py-space-xs text-xs font-medium",
                                status.className,
                              )}
                            >
                              <StatusIcon
                                size={13}
                                className={cx(
                                  run.status === "RUNNING" &&
                                    "animate-spin motion-reduce:animate-none",
                                )}
                                aria-hidden="true"
                              />
                              {status.label}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-space-md py-space-md text-on-surface-variant">
                            {formatDate(run.createdAt)}
                          </td>
                          <td className="whitespace-nowrap px-space-lg py-space-md text-right font-mono text-xs text-on-surface-variant">
                            {formatDuration(run.executionTimeMs)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between gap-space-md border-t border-outline-variant px-space-lg py-space-md">
                <p className="text-xs text-on-surface-variant">
                  Page {meta.page} of {Math.max(meta.totalPages, 1)}
                </p>
                <div className="flex gap-space-sm">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1 || loading}
                    className="cursor-pointer rounded-sm border border-outline-variant px-space-md py-space-sm text-sm text-on-surface hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(meta.totalPages, current + 1),
                      )
                    }
                    disabled={page >= meta.totalPages || loading}
                    className="cursor-pointer rounded-sm border border-outline-variant px-space-md py-space-sm text-sm text-on-surface hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </section>
    </MainLayout>
  );
};

export default GeneratorPrevious;
