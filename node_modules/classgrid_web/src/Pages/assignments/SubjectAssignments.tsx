import { ArrowLeft, Loader, Search } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SubjectMatrix from "../../components/SubjectMatrix";

import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import { useSubjectStore } from "../../store/subject.store";
import LoadElement from "../../components/Loader/LoadElement";
import { useAssignmentStore } from "../../store/assignment.store";
import type { IClassLevel } from "../../interface/class.interface";
import api from "../../lib/axios";
import { handleRequest } from "../../lib/request";
import { cellKey } from "../../utils/subjectMatrix";

const STAGE_ORDER = { JSS: 0, SS: 1 } as const;

const BUTTON =
  "inline-flex cursor-pointer items-center justify-center rounded-sm px-space-lg py-space-sm text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const AssignSubjects = () => {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [classLevels, setClassLevels] = useState<IClassLevel[]>([]);
  const [saved, setSaved] = useState<Set<string>>(() => new Set());
  const [assigned, setAssigned] = useState<Set<string>>(() => new Set());

  // ── Store data ────────────────────────────────────────────────────────────
  const fetchedSubjects = useSubjectStore((s) => s.subjects);
  const getAssignments = useAssignmentStore((s) => s.getSubjectAssignments);
  const getSubjects = useSubjectStore((s) => s.getSubjects);

  const updateSubjectAssignments = useAssignmentStore(
    (s) => s.updateSubjectAssignments,
  );

  const [loading, setLoading] = useState({
    subjects: true,
    classLevels: true,
    assignments: true,
  });

  useEffect(() => {
    let cancelled = false;

    const loadClassLevels = async () => {
      const levels: IClassLevel[] = [];
      let totalPages = 1;
      for (let page = 1; page <= totalPages; page += 1) {
        const result = await handleRequest<IClassLevel[]>({
          request: () =>
            api.get("/class-levels", { params: { page, limit: 100 } }),
          showToast: false,
        });
        if (!result.success || !Array.isArray(result.data.data)) {
          throw new Error("Could not load class levels. Try again.");
        }
        levels.push(...result.data.data);
        const reportedTotalPages = Number(result.data.details?.totalPages);
        totalPages =
          Number.isInteger(reportedTotalPages) && reportedTotalPages > 0
            ? reportedTotalPages
            : page;
      }
      return levels;
    };

    const load = async () => {
      const [subjectResult, levelResult, assignmentResult] =
        await Promise.allSettled([
          getSubjects(),
          loadClassLevels(),
          getAssignments(),
        ]);
      if (cancelled) return;

      const errors: string[] = [];
      if (subjectResult.status === "rejected" || !subjectResult.value.success) {
        errors.push(
          (subjectResult.status === "fulfilled" &&
            subjectResult.value.message) ||
            "Could not load subjects. Try again.",
        );
      }
      if (levelResult.status === "rejected") {
        errors.push("Could not load class levels. Try again.");
      }
      if (
        assignmentResult.status === "rejected" ||
        !assignmentResult.value.success
      ) {
        errors.push(
          (assignmentResult.status === "fulfilled" &&
            assignmentResult.value.message) ||
            "Could not load subject assignments. Try again.",
        );
      }

      if (errors.length > 0) {
        setLoadError(errors.join(" "));
      } else if (
        levelResult.status === "fulfilled" &&
        assignmentResult.status === "fulfilled"
      ) {
        const next = new Set(
          (assignmentResult.value.data ?? []).map((a) =>
            cellKey(a.classLevelId, a.subjectId),
          ),
        );
        setClassLevels(levelResult.value);
        setSaved(next);
        setAssigned(new Set(next));
      }
      setLoading({ subjects: false, classLevels: false, assignments: false });
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [getSubjects, getAssignments, loadAttempt]);

  const isInitialLoading =
    loading.subjects || loading.classLevels || loading.assignments;

  // ── Derived data. Depend on the real arrays so this recomputes on fetch.
  const levels = useMemo(
    () =>
      classLevels
        .filter(
          (l) =>
            l.isActive || [...saved].some((key) => key.startsWith(`${l.id}|`)),
        )
        .sort(
          (a, b) =>
            STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage] || a.rank - b.rank,
        ),
    [classLevels, saved],
  );

  const allSubjects = useMemo(() => {
    const historicallyAssigned = new Set(
      [...saved].map((key) => key.split("|")[1]),
    );
    return fetchedSubjects
      .filter(
        (subject) => subject.isActive || historicallyAssigned.has(subject.id),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [saved, fetchedSubjects]);

  const subjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allSubjects;
    return allSubjects.filter((s) =>
      `${s.name} ${s.code ?? ""}`.toLowerCase().includes(q),
    );
  }, [allSubjects, query]);

  const added = useMemo(
    () => [...assigned].filter((k) => !saved.has(k)).length,
    [assigned, saved],
  );
  const removed = useMemo(
    () => [...saved].filter((k) => !assigned.has(k)).length,
    [assigned, saved],
  );
  const pending = added + removed;

  const toggle = (classLevelId: string, subjectId: string) => {
    const key = cellKey(classLevelId, subjectId);
    setAssigned((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleMany = (keys: string[], on: boolean) => {
    setAssigned((prev) => {
      const next = new Set(prev);
      keys.forEach((k) => (on ? next.add(k) : next.delete(k)));
      return next;
    });
  };

  const save = async () => {
    setIsSaving(true);
    setSaveError(null);
    const snapshot = new Set(assigned);
    const parse = (key: string) => {
      const [classLevelId, subjectId] = key.split("|");
      return { classLevelId, subjectId };
    };

    const toAdd = [...assigned].filter((k) => !saved.has(k)).map(parse);
    const toRemove = [...saved].filter((k) => !assigned.has(k)).map(parse);

    try {
      const result = await updateSubjectAssignments({
        additions: toAdd,
        removals: toRemove,
      });
      if (!result.success) {
        throw new Error(result.message || "Failed to save assignments.");
      }
      // Snapshot the current selection as the new baseline.
      setSaved(snapshot);
      setAssigned(new Set(snapshot));
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save assignments.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const discard = () => setAssigned(new Set(saved));

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-md">
        <div className="space-y-space-sm">
          <Link
            to="/assignments"
            className="inline-flex items-center gap-space-xs rounded-sm text-sm text-on-surface-variant transition-colors hover:text-on-surface motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to assignments
          </Link>

          <TitleCard
            showActionButton={false}
            description="Tick the subjects each class level offers. A choice applies to every arm in that level, so JSS 1 A, B and C all share it. A dash means the subject isn’t taught at that stage."
            title="Assign Subjects to Class Levels"
            secondaryAction={null}
          />
        </div>

        {/* Only the matrix area is replaced by the loader, not the whole page. */}
        {isInitialLoading ? (
          <LoadElement
            states={[
              { message: "Loading subjects…", loading: loading.subjects },
              {
                message: "Loading class levels…",
                loading: loading.classLevels,
              },
              {
                message: "Loading assignments…",
                loading: loading.assignments,
              },
            ]}
          />
        ) : loadError ? (
          <div className="space-y-space-md" role="alert">
            <p className="rounded-sm bg-error-container p-space-md text-sm text-on-error-container">
              {loadError}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading({
                  subjects: true,
                  classLevels: true,
                  assignments: true,
                });
                setLoadError(null);
                setLoadAttempt((attempt) => attempt + 1);
              }}
              className={`${BUTTON} border border-outline-variant text-on-surface hover:bg-surface-container`}
            >
              Retry loading
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-space-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="relative sm:w-72">
                <label htmlFor={searchId} className="sr-only">
                  Search subjects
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
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search subjects…"
                  autoComplete="off"
                  className="w-full rounded-sm border border-(--input-border) bg-(--input-bg) py-space-sm pl-9 pr-space-md text-sm text-on-surface placeholder:text-on-surface-variant/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <p aria-live="polite" className="text-sm text-on-surface-variant">
                Showing {subjects.length} of {allSubjects.length} subjects
                across {levels.length} class levels
              </p>
            </div>

            {subjects.length > 0 ? (
              <SubjectMatrix
                levels={levels}
                subjects={subjects}
                assigned={assigned}
                saved={saved}
                disabled={isSaving}
                onToggle={toggle}
                onToggleMany={toggleMany}
              />
            ) : (
              <p
                role="status"
                className="rounded-sm border border-dashed border-outline-variant p-space-xl text-center text-sm text-on-surface-variant"
              >
                No subjects match “{query.trim()}”.
              </p>
            )}

            {saveError && (
              <p
                role="alert"
                className="rounded-sm bg-error-container p-space-md text-sm text-on-error-container"
              >
                {saveError}
              </p>
            )}

            {pending > 0 && (
              <div
                role="region"
                aria-label="Unsaved changes"
                className="sticky bottom-space-md z-10 flex flex-wrap items-center justify-between gap-space-sm rounded-sm border border-outline-variant bg-surface p-space-md shadow-lg"
              >
                <p aria-live="polite" className="text-sm text-on-surface">
                  <span className="font-medium">Unsaved changes:</span>{" "}
                  <span className="font-mono text-xs">
                    {added} added · {removed} removed
                  </span>
                </p>
                <div className="flex gap-space-sm">
                  <button
                    type="button"
                    onClick={discard}
                    disabled={isSaving}
                    className={`${BUTTON} text-on-surface hover:bg-surface-container`}
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={isSaving}
                    className={`${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`}
                  >
                    {isSaving ? (
                      <>
                        <Loader
                          size={16}
                          strokeWidth={2}
                          className="motion-safe:animate-spin"
                          aria-hidden="true"
                        />
                        Saving…
                      </>
                    ) : (
                      "Save changes"
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </MainLayout>
  );
};

export default AssignSubjects;
