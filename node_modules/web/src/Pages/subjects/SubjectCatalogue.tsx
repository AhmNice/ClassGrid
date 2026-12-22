import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import toast from "react-hot-toast";
import MainLayout from "../../layout/MainLayout.tsx";
import TitleCard from "../../components/TitleCard.tsx";
import SubjectCatalogueCard from "../../components/subjects/catalogue/card/catalogue.card.tsx";
import type { SubjectCatalogue } from "../../components/subjects/catalogue/catalogue.types.ts";
import type { ClassStage } from "../../interface/class.interface.ts";
import api from "../../lib/axios.ts";
import { handleRequest } from "../../lib/request.ts";
import ChangesPanel from "../../components/card/ChangesPanel.tsx";
import { useSubjectStore } from "../../store/subject.store.ts";

type RawSubjectCatalogue = Omit<SubjectCatalogue, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};
type RawSubjectCatalogueResponse = Record<ClassStage, RawSubjectCatalogue[]>;

const FETCH_ERROR = "Could not load the subject catalogue. Try again.";
const SKELETON_COUNT = 6;
const GENERAL_TRACK = "General";

const trackOf = (subject: SubjectCatalogue) =>
  subject.suggestedTrack?.trim() || GENERAL_TRACK;

const fieldClasses =
  "w-full rounded-control border border-border-strong bg-surface px-space-sm py-space-sm text-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-surface-container-low disabled:text-on-surface-variant";

// Renamed so the component no longer shares a name with the imported type.
const SubjectCataloguePage = () => {
  const [catalogue, setCatalogue] = useState<SubjectCatalogue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<ClassStage | "ALL">("ALL");
  const [track, setTrack] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [isSaving, setIsSaving] = useState(false);
  const subjects = useSubjectStore((state) => state.subjects);
  const refreshSubjects = useSubjectStore((state) => state.getSubjects);

  // Subjects the school already has. Fill this from your school-subjects
  // store or endpoint; cards for these render as "Added" and stay disabled.
  const importedIds = useMemo(
    () =>
      new Set(
        catalogue
          .filter((item) =>
            subjects.some(
              (subject) =>
                subject.name.trim().toLowerCase() ===
                  item.name.trim().toLowerCase() ||
                (!!item.code &&
                  subject.code?.trim().toLowerCase() ===
                    item.code.trim().toLowerCase()),
            ),
          )
          .map((item) => item.id),
      ),
    [catalogue, subjects],
  );

  const loadCatalogue = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);

    await handleRequest<RawSubjectCatalogueResponse>({
      request: () =>
        api.get("/subjects/catalogue", {
          params: { isActive: true },
          signal,
        }),
      onSuccess: (response) => {
        if (signal?.aborted) return;
        const subjects = [
          ...(response.data?.JSS ?? []),
          ...(response.data?.SS ?? []),
        ]
          .map((subject): SubjectCatalogue => ({
            ...subject,
            createdAt: new Date(subject.createdAt),
            updatedAt: new Date(subject.updatedAt),
          }))
          .filter((subject) => subject.isActive);
        setCatalogue(subjects);
      },
      onError: (requestError) => {
        if (signal?.aborted) return;
        setError(requestError.response?.data?.message ?? FETCH_ERROR);
      },
      showToast: false,
    });

    if (!signal?.aborted) setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => loadCatalogue(controller.signal));
    void Promise.resolve().then(() => refreshSubjects());
    return () => controller.abort();
  }, [loadCatalogue, refreshSubjects]);

  const tracks = useMemo(
    () =>
      Array.from(
        new Set(catalogue.filter((s) => s.stage === "SS").map(trackOf)),
      ).sort((a, b) => a.localeCompare(b)),
    [catalogue],
  );

  const filteredCatalogue = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();

    return catalogue.filter((subject) => {
      const matchesQuery =
        q.length === 0 ||
        `${subject.name} ${subject.code ?? ""} ${subject.description ?? ""}`
          .toLocaleLowerCase()
          .includes(q);
      const matchesStage = stage === "ALL" || subject.stage === stage;
      const matchesTrack =
        track === "ALL" ||
        (subject.stage === "SS" && trackOf(subject) === track);

      return matchesQuery && matchesStage && matchesTrack;
    });
  }, [catalogue, query, stage, track]);

  const hasActiveFilters =
    query.trim() !== "" || stage !== "ALL" || track !== "ALL";

  const selectableVisible = useMemo(
    () => filteredCatalogue.filter((s) => !importedIds.has(s.id)),
    [filteredCatalogue, importedIds],
  );
  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((s) => selectedIds.has(s.id));

  // Stable identity so memoised cards only re-render when their own props change.
  const toggleSelection = useCallback((subject: SubjectCatalogue) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(subject.id)) next.delete(subject.id);
      else next.add(subject.id);
      return next;
    });
  }, []);

  const toggleAllVisible = () => {
    setSelectedIds((current) => {
      const next = new Set(current);
      for (const subject of selectableVisible) {
        if (allVisibleSelected) next.delete(subject.id);
        else next.add(subject.id);
      }
      return next;
    });
  };

  const handleStageChange = (value: ClassStage | "ALL") => {
    setStage(value);
    // Tracks only exist for SS, so a stale track would hide everything.
    if (value === "JSS") setTrack("ALL");
  };

  const clearFilters = () => {
    setQuery("");
    setStage("ALL");
    setTrack("ALL");
  };

  // Derived instead of stored, so it can never drift from the selection.
  const addedKeys = useMemo(
    () =>
      catalogue
        .filter((s) => selectedIds.has(s.id))
        .map((s) => s.code ?? s.name),
    [catalogue, selectedIds],
  );
  const hasUnsavedChanges = selectedIds.size > 0;

  const discardChanges = () => setSelectedIds(new Set());

  const saveChanges = async () => {
    if (selectedIds.size === 0 || isSaving) return;
    setIsSaving(true);
    await handleRequest<{ imported: unknown[]; alreadyPresent: unknown[] }>({
      request: () =>
        api.post("/subjects/import", { catalogueIds: [...selectedIds] }),
      onSuccess: async (response) => {
        const added = response.data?.imported.length ?? 0;
        const existing = response.data?.alreadyPresent.length ?? 0;
        toast.success(
          `${added} subject${added === 1 ? "" : "s"} added${existing ? `; ${existing} already present` : ""}`,
        );
        await refreshSubjects();
        setSelectedIds(new Set());
      },
      onError: (requestError) =>
        toast.error(
          requestError.response?.data?.message ??
            "Could not import subjects. Try again.",
        ),
      showToast: false,
    });
    setIsSaving(false);
  };

  const isStageJss = stage === "JSS";

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-md">
        <TitleCard
          title="Subject Catalogue"
          description="Browse the available Nigerian secondary school subjects and add the ones your school offers to its subject directory."
          showActionButton={false}
          secondaryAction={null}
        />

        <div
          role="search"
          className="flex flex-col gap-space-md rounded-card border border-border bg-surface p-space-md shadow-card"
        >
          <div className="flex flex-wrap items-end gap-space-sm">
            <label className="min-w-52 flex-1">
              <span className="mb-space-xs block text-xs font-medium text-on-surface-variant">
                Search subjects
              </span>
              <span className="relative block">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-space-sm top-1/2 -translate-y-1/2 text-on-surface-variant"
                />
                <input
                  type="search"
                  autoComplete="off"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, code, or description"
                  className={`${fieldClasses} pl-9`}
                />
              </span>
            </label>

            <label className="min-w-36">
              <span className="mb-space-xs block text-xs font-medium text-on-surface-variant">
                Stage
              </span>
              <select
                value={stage}
                onChange={(event) =>
                  handleStageChange(event.target.value as ClassStage | "ALL")
                }
                className={fieldClasses}
              >
                <option value="ALL">All stages</option>
                <option value="JSS">JSS</option>
                <option value="SS">SS</option>
              </select>
            </label>

            <label className="min-w-40">
              <span className="mb-space-xs block text-xs font-medium text-on-surface-variant">
                Track
              </span>
              <select
                value={track}
                disabled={isStageJss || tracks.length === 0}
                onChange={(event) => setTrack(event.target.value)}
                className={fieldClasses}
              >
                <option value="ALL">All tracks</option>
                {tracks.map((suggestedTrack) => (
                  <option key={suggestedTrack} value={suggestedTrack}>
                    {suggestedTrack}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-space-sm">
            <p
              aria-live="polite"
              className="num text-xs text-on-surface-variant"
            >
              {selectedIds.size} selected
              {!loading &&
                ` · ${filteredCatalogue.length} of ${catalogue.length} subjects`}
            </p>

            <div className="flex items-center gap-space-xs">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-space-xs rounded-control px-space-sm py-space-xs text-xs font-medium text-on-surface-variant hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X size={14} aria-hidden="true" />
                  Clear filters
                </button>
              )}
              <button
                type="button"
                onClick={toggleAllVisible}
                disabled={loading || isSaving || selectableVisible.length === 0}
                className="rounded-control px-space-sm py-space-xs text-xs font-medium text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:text-on-surface-variant disabled:hover:bg-transparent"
              >
                {allVisibleSelected ? "Deselect all shown" : "Select all shown"}
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div role="status" aria-label="Loading subject catalogue">
            <ul className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <li key={i} aria-hidden="true" className="skeleton h-36" />
              ))}
            </ul>
            <span className="sr-only">Loading subject catalogue…</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-space-sm rounded-card border border-error/40 bg-error-container p-space-md text-sm text-on-error-container"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadCatalogue()}
              className="rounded-control px-space-sm py-space-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Try again
            </button>
          </div>
        ) : filteredCatalogue.length === 0 ? (
          <div className="flex flex-col items-center gap-space-sm rounded-card border border-border bg-surface p-space-xl text-center text-sm text-on-surface-variant">
            <p>
              {catalogue.length === 0
                ? "No active subjects are available in the catalogue."
                : "No subjects match these filters."}
            </p>
            {catalogue.length > 0 && hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-control px-space-sm py-space-xs font-medium text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-space-md md:grid-cols-2 lg:grid-cols-3">
            {filteredCatalogue.map((subject) => (
              <li key={subject.id}>
                <SubjectCatalogueCard
                  subject={subject}
                  selected={selectedIds.has(subject.id)}
                  isImported={importedIds.has(subject.id)}
                  onSelect={toggleSelection}
                />
              </li>
            ))}
          </ul>
        )}

        {hasUnsavedChanges && (
          <ChangesPanel
            addedKeys={addedKeys}
            removedKeys={[]}
            isSaving={isSaving}
            save={saveChanges}
            discard={discardChanges}
            showRemove={false}
          />
        )}
      </section>
    </MainLayout>
  );
};

export default SubjectCataloguePage;
