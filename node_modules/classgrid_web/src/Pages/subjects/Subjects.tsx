import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Import, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import SubjectModal from "../../components/modal/SubjectModal";
import ConfirmModal from "../../components/modal/ConfirmModal";
import SubjectFilter from "../../components/subjects/SubjectFilter";
import SubjectsTable from "../../components/subjects/SubjectsTable";
import ImportSubjectsModal from "../../components/subjects/ImportSubjectsModal";
import { DEFAULT_SUBJECT_FILTERS, type SubjectFilterState } from "../../components/subjects/Subject.type";
import type { ISubject, ISubjectCreate, ISubjectUpdate } from "../../interface/subject.interface";
import { useSubjectStore } from "../../store/subject.store";
import { useClassStore } from "../../store/class.store";
import { schoolName } from "../../utils/general";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const Subjects = () => {
  const [formOpen, setFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [toEdit, setToEdit] = useState<ISubject | null>(null);
  const [toDelete, setToDelete] = useState<ISubject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [filters, setFilters] = useState<SubjectFilterState>(DEFAULT_SUBJECT_FILTERS);

  const subjects = useSubjectStore((s) => s.subjects);
  const fetchSubjects = useSubjectStore((s) => s.getSubjects);
  const isStoreLoading = useSubjectStore((s) => s.loading);
  const error = useSubjectStore((s) => s.error);
  const createSubject = useSubjectStore((s) => s.createSubject);
  const updateSubject = useSubjectStore((s) => s.updateSubject);
  const deleteSubject = useSubjectStore((s) => s.deleteSubject);
  const tracks = useClassStore((s) => s.academicTracks);
  const tracksLoading = useClassStore((s) => s.tracksLoading);
  const tracksError = useClassStore((s) => s.tracksError);
  const getAcademicTracks = useClassStore((s) => s.getAcademicTracks);

  const [refreshing, setRefreshing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(subjects.length > 0);
  const started = useRef(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchSubjects();
    } catch {
      // The store records `error`.
    } finally {
      setRefreshing(false);
      setHasLoaded(true);
    }
  }, [fetchSubjects]);

  useEffect(() => {
    void getAcademicTracks();
  }, [getAcademicTracks]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (subjects.length === 0) queueMicrotask(() => void load());
  }, [subjects.length, load]);

  const filtered = useMemo(() => {
    const q = (filters.query ?? "").trim().toLowerCase();
    return subjects.filter((s) => {
      if (filters.isActive !== "ALL" && (s.isActive ? "ACTIVE" : "INACTIVE") !== filters.isActive) return false;
      if (q && !`${s.name} ${s.code ?? ""}`.toLowerCase().includes(q)) return false;
      if (filters.classStage !== "ALL" && !s.classStage?.includes(filters.classStage)) return false;
      if (filters.classTrack === "ALL") return true;
      if (filters.classTrack === "__general") {
        return s.classStage?.includes("SS") && !s.classStage.includes("JSS") && !s.academicTrackId;
      }
      return s.academicTrackId === filters.classTrack;
    });
  }, [subjects, filters]);

  const errorMessage = !error
    ? null
    : typeof error === "string"
      ? error
      : ((error as { message?: string }).message ?? "Could not load subjects.");

  const busy = refreshing || isStoreLoading;
  const showSkeleton = subjects.length === 0 && (busy || (!hasLoaded && !errorMessage));
  const showEmpty = !showSkeleton && !errorMessage && filtered.length === 0;

  const closeForm = () => {
    setFormOpen(false);
    setToEdit(null);
  };

  const onSubmit = async (data: ISubjectCreate | ISubjectUpdate) => {
    const res = toEdit
      ? await updateSubject({ ...(data as ISubjectCreate), id: toEdit.id })
      : await createSubject(data as ISubjectCreate);
    if (res?.success !== false) void load();
    return res;
  };

  const confirmDelete = async () => {
    if (!toDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteSubject(toDelete.id);
      if (result.success) {
        toast.success(result.message || "Subject deleted");
        setToDelete(null);
      } else {
        toast.error(result.message || "Could not delete the subject");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <MainLayout>
      <section className="flex flex-col gap-space-lg">
        <TitleCard
          title="Subjects & Curriculum"
          description={`Manage your school's subjects, organize them by academic level and track, and configure their weekly teaching requirements for ${schoolName}.`}
          actionLabel="Add Subjects"
          onButtonClick={() => setImportOpen(true)}
          secondaryAction={{ label: "Import from Catalogue", to: "/subjects/catalogue", icon: <Import strokeWidth={2} size={16} /> }}
        />

        <div className="flex flex-wrap items-center justify-between gap-space-sm">
          <SubjectFilter subjects={subjects} filters={filters} onChange={setFilters} />
          <div className="flex items-center gap-space-md text-xs text-on-surface-variant">
            <span aria-live="polite" className="tabular-nums">
              {!showSkeleton && `${filtered.length} of ${subjects.length} subjects`}
            </span>
            <button type="button" onClick={() => void load()} disabled={busy} className={`inline-flex items-center gap-space-xs rounded-control border border-outline-variant/50 px-space-md py-space-sm font-medium transition-colors hover:bg-surface-container disabled:opacity-60 ${FOCUS}`}>
              <RefreshCw size={14} aria-hidden="true" className={busy ? "motion-safe:animate-spin" : undefined} />
              Refresh
            </button>
          </div>
        </div>

        {errorMessage && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-space-sm rounded-control bg-error-container px-space-lg py-space-md text-sm text-on-error-container">
            <span>{errorMessage}</span>
            <button type="button" onClick={() => void load()} className={`font-medium underline ${FOCUS}`}>Try again</button>
          </div>
        )}

        {showEmpty && (
          <div className="rounded-xl border border-dashed border-outline-variant p-space-xl text-center">
            <p className="font-medium text-on-surface">{subjects.length === 0 ? "No subjects yet" : "No matching subjects"}</p>
            <p className="mt-space-xs text-sm text-on-surface-variant">
              {subjects.length === 0 ? "Add your first subjects to start building the curriculum." : "Try a different search or filter."}
            </p>
            <button type="button" onClick={() => (subjects.length === 0 ? setImportOpen(true) : setFilters(DEFAULT_SUBJECT_FILTERS))} className={`mt-space-md rounded-control border border-outline-variant px-space-md py-space-sm text-sm font-medium text-on-surface hover:bg-surface-container ${FOCUS}`}>
              {subjects.length === 0 ? "Add subjects" : "Clear filters"}
            </button>
          </div>
        )}

        {(showSkeleton || filtered.length > 0) && (
          <SubjectsTable
            subjects={filtered}
            loading={showSkeleton}
            dimmed={busy && !showSkeleton}
            onEdit={(subject) => {
              setToEdit(subject);
              setFormOpen(true);
            }}
            onDelete={setToDelete}
          />
        )}

        {formOpen && (
          <SubjectModal
            onClose={closeForm}
            onSubmit={onSubmit}
            subject={toEdit ?? undefined}
            tracks={tracks}
            tracksLoading={tracksLoading}
            tracksError={tracksError}
            onRetryTracks={() => void getAcademicTracks()}
          />
        )}
        {toDelete && (
          <ConfirmModal
            title="Delete subject?"
            message={`This will permanently delete “${toDelete.name}”. This action cannot be undone.`}
            confirmLabel="Delete subject"
            destructive
            isProcessing={isDeleting}
            onConfirm={() => void confirmDelete()}
            onClose={() => {
              if (!isDeleting) setToDelete(null);
            }}
          />
        )}
        {importOpen && (
          <ImportSubjectsModal
            subjects={subjects}
            onClose={() => setImportOpen(false)}
            onCreateOne={() => {
              setImportOpen(false);
              setToEdit(null);
              setFormOpen(true);
            }}
            onImported={load}
          />
        )}
      </section>
    </MainLayout>
  );
};

export default Subjects;
