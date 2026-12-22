import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MainLayout from "../../layout/MainLayout";
import TitleCard from "../../components/TitleCard";
import { Download, FileUp, Import, Loader2, Pencil, RefreshCw, Trash2, X } from "lucide-react";
import SubjectModal from "../../components/modal/SubjectModal";
import ConfirmModal from "../../components/modal/ConfirmModal";
import { schoolName } from "../../utils/general";
import SubjectFilter from "../../components/subjects/SubjectFilter";
import {
  DEFAULT_SUBJECT_FILTERS,
  type SubjectFilterState,
  type SubjectStatus,
} from "../../components/subjects/Subject.type";
import { useSubjectStore } from "../../store/subject.store";
import type {
  ISubject,
  ISubjectCreate,
  ISubjectUpdate,
} from "../../interface/subject.interface";
import { useClassStore } from "../../store/class.store";
import api from "../../lib/axios";
import toast from "react-hot-toast";
import { MAX_CSV_BYTES, MAX_CSV_ROWS, parseSubjectCsv, type CsvSubjectRow } from "../../utils/subjectCsv";

const SKELETON_ROWS = 5;

const Subjects = () => {
  const [primaryModal, setPrimaryModal] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<CsvSubjectRow[]>([]);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvResult, setCsvResult] = useState<{ imported: number; duplicates: number; processed: number } | null>(null);
  const [toEdit, setToEdit] = useState<ISubject | null>(null);
  const [subjectToDelete, setSubjectToDelete] = useState<ISubject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [filters, setFilters] = useState<SubjectFilterState>(
    DEFAULT_SUBJECT_FILTERS,
  );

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

  // ── Local loading state ─────────────────────────────────────────────────
  // `initial`    → first fetch, no data on screen yet → show skeleton
  // `refreshing` → re-fetch with data already visible → show subtle spinner
  const [loading, setLoading] = useState({
    initial: subjects.length === 0,
    refreshing: false,
  });
  // Tracks whether the first fetch has settled (success or failure).
  const [hasLoadedOnce, setHasLoadedOnce] = useState(subjects.length > 0);
  const mountedRef = useRef(true);

  useEffect(() => {
    void getAcademicTracks();
  }, [getAcademicTracks]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(
    async (mode: "initial" | "refresh") => {
      if (mode === "initial") {
        setLoading({ initial: true, refreshing: false });
      } else {
        setLoading((l) => ({ ...l, refreshing: true }));
      }

      try {
        await fetchSubjects();
      } catch {
        // Store already records `error`; keep UI alive.
      } finally {
        if (mountedRef.current) {
          setLoading({ initial: false, refreshing: false });
          setHasLoadedOnce(true);
        }
      }
    },
    [fetchSubjects],
  );

  // First mount: fetch if store is empty.
  useEffect(() => {
    if (subjects.length === 0) {
      queueMicrotask(() => void load("initial"));
    } else {
      queueMicrotask(() => setHasLoadedOnce(true));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Modal handlers ──────────────────────────────────────────────────────
  const openCreate = () => {
    setToEdit(null);
    setCsvOpen(true);
  };

  const openEdit = (subject: ISubject) => {
    setToEdit(subject);
    setPrimaryModal(true);
  };

  const closeModal = () => {
    setPrimaryModal(false);
    setToEdit(null);
  };

  const confirmDeleteSubject = async () => {
    if (!subjectToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      const result = await deleteSubject(subjectToDelete.id);
      if (result.success) {
        toast.success(result.message || "Subject deleted");
        setSubjectToDelete(null);
      } else {
        toast.error(result.message || "Could not delete the subject");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Single handler for both create and edit.
   * After a successful mutation, trigger a background refresh so the list
   * reflects server-computed fields (e.g. derived codes, timestamps).
   */
  const onSubmit = async (data: ISubjectCreate | ISubjectUpdate) => {
    const res = toEdit
      ? await updateSubject({ ...(data as ISubjectCreate), id: toEdit.id })
      : await createSubject(data as ISubjectCreate);

    if (res?.success !== false) {
      void load("refresh");
    }
    return res;
  };

  // ── Derived data ────────────────────────────────────────────────────────
  const statusOf = (s: ISubject): SubjectStatus =>
    s.isActive ? "ACTIVE" : "INACTIVE";

  const filteredSubjects = useMemo(() => {
    const q = (filters.query ?? "").trim().toLowerCase();
    return subjects.filter((s) => {
      if (filters.isActive !== "ALL" && statusOf(s) !== filters.isActive) {
        return false;
      }
      if (q && !`${s.name} ${s.code ?? ""}`.toLowerCase().includes(q)) {
        return false;
      }
      if (filters.classTrack !== "ALL") {
        if (filters.classTrack === "__general") {
          if (
            !s.classStage.includes("SS") ||
            s.classStage.includes("JSS") ||
            s.academicTrackId
          )
            return false;
        } else if (s.academicTrackId !== filters.classTrack) {
          return false;
        }
      }
      return true;
    });
  }, [subjects, filters]);

  const errorMessage = !error
    ? null
    : typeof error === "string"
      ? error
      : ((error as { message?: string }).message ?? "Could not load subjects.");

  // `busy` also covers the store's own loading flag for external refetches.
  const showSkeleton =
    (loading.initial || isStoreLoading) && subjects.length === 0;
  const showRefreshSpinner = loading.refreshing && subjects.length > 0;
  const showEmpty =
    hasLoadedOnce &&
    !showSkeleton &&
    !showRefreshSpinner &&
    !errorMessage &&
    filteredSubjects.length === 0;

  return (
    <MainLayout>
      <section className="flex flex-col gap-3">
        <TitleCard
          title="Subjects & Curriculum"
          description={`Manage your school's subjects, organize them by academic level and track, and configure their weekly teaching requirements for ${schoolName}.`}
          actionLabel="Add Subjects"
          onButtonClick={openCreate}
          secondaryAction={{ label: "Import from Catalogue", to: "/subjects/catalogue", icon: <Import strokeWidth={2} size={16} /> }}
        />

        <div className="flex flex-wrap items-center justify-between gap-space-sm">
          <SubjectFilter
            subjects={subjects}
            filters={filters}
            onChange={setFilters}
          />
          <button
            type="button"
            onClick={() => void load("refresh")}
            disabled={loading.refreshing || isStoreLoading}
            aria-label="Refresh subjects"
            className="inline-flex items-center gap-space-xs rounded-sm px-space-sm py-1 text-xs font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={
                loading.refreshing || isStoreLoading
                  ? "motion-safe:animate-spin"
                  : undefined
              }
            />
            Refresh
          </button>
        </div>

        {/* ── Skeleton (first load) ─────────────────────────────────────── */}
        {showSkeleton && (
          <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="overflow-hidden rounded-xl border border-outline-variant/30"
          >
            <div className="flex items-center justify-center gap-space-sm bg-surface-container p-space-sm text-xs text-on-surface-variant">
              <Loader2
                size={14}
                className="motion-safe:animate-spin"
                aria-hidden="true"
              />
              Loading subjects…
            </div>
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container text-on-surface-variant">
                <tr>
                  <th className="px-space-md py-space-sm font-medium">Name</th>
                  <th className="px-space-md py-space-sm font-medium">Code</th>
                  <th className="px-space-md py-space-sm font-medium">
                    Class Stage
                  </th>
                  <th className="px-space-md py-space-sm font-medium">Track</th>
                  <th className="px-space-md py-space-sm font-medium">
                    Periods / week
                  </th>
                  <th className="px-space-md py-space-sm font-medium">
                    Status
                  </th>
                  <th className="px-space-md py-space-sm font-medium text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                  <tr
                    key={i}
                    className="border-t border-outline-variant/20"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-space-md py-space-sm">
                        <div className="h-3 w-full max-w-[10rem] animate-pulse rounded bg-surface-container-high" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Error ─────────────────────────────────────────────────────── */}
        {errorMessage && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-space-sm rounded-sm bg-error-container px-space-md py-space-sm text-sm text-on-error-container"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() =>
                void load(subjects.length === 0 ? "initial" : "refresh")
              }
              className="rounded-sm px-space-sm py-1 text-xs font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Retry
            </button>
          </div>
        )}

        {/* ── Empty ─────────────────────────────────────────────────────── */}
        {showEmpty && (
          <div className="rounded-xl bg-surface-container p-space-xl text-center text-sm text-on-surface-variant">
            {subjects.length === 0
              ? "No subjects yet. Add one to get started."
              : "No subjects match the current filters."}
          </div>
        )}

        {/* ── Table ─────────────────────────────────────────────────────── */}
        {filteredSubjects.length > 0 && (
          <div className="relative overflow-hidden rounded-xl border border-outline-variant/30">
            {/* Refresh bar: never blanks the table, just dims + animates. */}
            {showRefreshSpinner && (
              <div
                role="status"
                aria-live="polite"
                aria-busy="true"
                className="absolute inset-x-0 top-0 z-10 flex items-center justify-center gap-space-xs bg-surface-container/90 py-1 text-xs text-on-surface-variant backdrop-blur-sm"
              >
                <Loader2
                  size={12}
                  className="motion-safe:animate-spin"
                  aria-hidden="true"
                />
                Refreshing…
              </div>
            )}
            <table
              className={
                "w-full text-left text-sm transition-opacity " +
                (showRefreshSpinner ? "opacity-60" : "opacity-100")
              }
            >
              <thead className="bg-surface-container text-on-surface-variant">
                <tr>
                  <th className="px-space-md py-space-sm font-medium">Name</th>
                  <th className="px-space-md py-space-sm font-medium">Code</th>
                  <th className="px-space-md py-space-sm font-medium">
                    Class Stage
                  </th>
                  <th className="px-space-md py-space-sm font-medium">Track</th>
                  <th className="px-space-md py-space-sm font-medium">
                    Periods / week
                  </th>
                  <th className="px-space-md py-space-sm font-medium">
                    Status
                  </th>
                  <th className="px-space-md py-space-sm font-medium text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((s) => (
                  <tr
                    key={s.id}
                    className="border-t border-outline-variant/20 text-on-surface"
                  >
                    <td className="px-space-md py-space-sm">{s.name}</td>
                    <td className="px-space-md py-space-sm font-mono text-xs">
                      {s.code ?? "—"}
                    </td>
                    <td className="px-space-md py-space-sm">
                      <span className="inline-flex items-center rounded-sm bg-surface-container px-space-sm py-0.5 text-xs">
                        {s.classStage.join(", ")}
                      </span>
                    </td>
                    <td className="px-space-md py-space-sm">
                      {s.academicTrack?.name ??
                        (s.classStage.includes("SS") &&
                        !s.classStage.includes("JSS")
                          ? "General"
                          : "—")}
                    </td>
                    <td className="px-space-md py-space-sm">
                      {s.defaultPeriodsPerWeek ?? "—"}
                    </td>
                    <td className="px-space-md py-space-sm">
                      <span
                        className={
                          s.isActive
                            ? "text-success"
                            : "text-on-surface-variant"
                        }
                      >
                        {s.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-space-md py-space-sm text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="inline-flex items-center gap-1 rounded-sm px-space-sm py-1 text-xs font-medium text-primary hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Pencil size={14} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubjectToDelete(s)}
                        aria-label={`Delete ${s.name}`}
                        className="ml-1 inline-flex items-center gap-1 rounded-sm px-space-sm py-1 text-xs font-medium text-error hover:bg-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {primaryModal && (
          <SubjectModal
            onClose={closeModal}
            onSubmit={onSubmit}
            subject={toEdit ?? undefined}
            tracks={tracks}
            tracksLoading={tracksLoading}
            tracksError={tracksError}
            onRetryTracks={() => void getAcademicTracks()}
          />
        )}
        {subjectToDelete && (
          <ConfirmModal
            title="Delete subject?"
            message={`This will permanently delete “${subjectToDelete.name}”. This action cannot be undone.`}
            confirmLabel="Delete subject"
            destructive
            isProcessing={isDeleting}
            onConfirm={() => void confirmDeleteSubject()}
            onClose={() => {
              if (!isDeleting) setSubjectToDelete(null);
            }}
          />
        )}
        {csvOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !csvBusy) setCsvOpen(false); }}>
            <section role="dialog" aria-modal="true" aria-labelledby="csv-import-title" className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-surface p-space-lg text-on-surface shadow-xl">
              <div className="flex items-start justify-between gap-4"><div><h2 id="csv-import-title" className="text-lg font-semibold">Add Subjects</h2><p className="mt-1 text-sm text-on-surface-variant">Choose a source for your school subject directory.</p></div><button type="button" aria-label="Close" disabled={csvBusy} onClick={() => setCsvOpen(false)} className="rounded p-2 hover:bg-surface-container"><X size={18}/></button></div>
              <div className="mt-4 flex flex-wrap gap-2"><a href="/subjects/catalogue" className="rounded-control border border-border-strong px-3 py-2 text-sm">Browse Subject Catalogue</a><button type="button" onClick={() => { setCsvRows([]); setCsvResult(null); }} className="rounded-control bg-primary px-3 py-2 text-sm text-on-primary">Upload CSV</button><button type="button" onClick={() => { setCsvOpen(false); setPrimaryModal(true); }} className="rounded-control border border-border-strong px-3 py-2 text-sm">Create one subject</button></div>
              <div className="mt-4 rounded-lg border border-outline-variant/30 p-4">
                <h3 className="font-medium">CSV import</h3><p className="mt-1 text-sm text-on-surface-variant">Use columns <code>name,code,stage,track</code>. Required: name and stage (JSS or SS). Maximum 2 MB and 1,000 rows.</p>
                <button type="button" className="mt-3 inline-flex items-center gap-2 rounded px-3 py-2 text-sm hover:bg-surface-container" onClick={() => { const csv = 'name,code,stage,track\nEnglish Studies,ENG,JSS,\nMathematics,MAT,JSS,\nBiology,BIO,SS,Science\nLiterature in English,LIT,SS,Arts\nEconomics,ECO,SS,Commercial\nEnglish Language,ENG,SS,\n'; const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'})); link.download = 'classgrid-subject-template.csv'; link.click(); URL.revokeObjectURL(link.href); }}><Download size={16}/>Download CSV template</button>
                <label className="mt-3 block text-sm font-medium">Select a CSV file<input className="mt-2 block w-full text-sm" type="file" accept=".csv,text/csv" disabled={csvBusy} onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; setCsvFile(file); setCsvResult(null); if (!file.name.toLowerCase().endsWith('.csv')) { toast.error('Choose a .csv file.'); setCsvRows([]); return; } if (file.size > MAX_CSV_BYTES) { toast.error('CSV files must be 2 MB or smaller.'); setCsvRows([]); return; } try { const parsed = parseSubjectCsv(await file.text(), tracks); if (parsed.length > MAX_CSV_ROWS) throw new Error('CSV files can contain at most 1,000 subject rows.'); setCsvRows(parsed); } catch (error) { setCsvRows([]); toast.error(error instanceof Error ? error.message : 'Could not read the CSV file.'); } }} /></label>
                {csvFile && <p className="mt-2 text-xs text-on-surface-variant">{csvFile.name} · {(csvFile.size / 1024).toFixed(1)} KB <button type="button" className="ml-2 underline" onClick={() => {setCsvFile(null);setCsvRows([]);}}>Replace file</button></p>}
              </div>
              {csvRows.length > 0 && <><div className="mt-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Preview · {csvRows.length} rows</h3><p className="text-sm text-on-surface-variant">{csvRows.filter((row) => !row.errors.length).length} ready · {csvRows.filter((row) => row.errors.length).length} need attention</p></div><div className="mt-2 max-h-72 overflow-auto rounded border border-outline-variant/30"><table className="w-full text-left text-sm"><thead className="sticky top-0 bg-surface-container"><tr><th className="p-2">Row</th><th className="p-2">Subject</th><th className="p-2">Code</th><th className="p-2">Stage</th><th className="p-2">Track</th><th className="p-2">Status</th></tr></thead><tbody>{csvRows.map((row, index) => { const duplicate = subjects.some((subject) => subject.name.trim().toLowerCase() === row.name.trim().toLowerCase() || (!!row.code && subject.code?.trim().toLowerCase() === row.code.toLowerCase())); const rowErrors = row.errors.filter((error) => !error.startsWith('Track not found') && !error.startsWith('Track name is ambiguous')); return <tr key={row.rowNumber} className="border-t border-outline-variant/20 align-top"><td className="p-2">{row.rowNumber}</td><td className="p-2">{row.name}</td><td className="p-2">{row.code ?? '—'}</td><td className="p-2">{row.stage}</td><td className="p-2">{row.stage === 'JSS' ? '—' : <select aria-label={`Track for row ${row.rowNumber}`} value={row.trackId ?? (row.track ? '__unresolved' : '')} onChange={(event) => setCsvRows((current) => current.map((item, itemIndex) => itemIndex === index ? {...item, trackId: event.target.value || null, track: event.target.value ? (tracks.find((track) => track.id === event.target.value)?.name ?? '') : '', errors: item.errors.filter((error) => !error.startsWith('Track not found') && !error.startsWith('Track name is ambiguous'))} : item))} className="max-w-40 rounded border bg-surface p-1"><option value="">General</option>{row.track && !row.trackId && <option value="__unresolved" disabled>{row.track} (unresolved)</option>}{tracks.filter((track) => track.isActive).map((track) => <option key={track.id} value={track.id}>{track.name}</option>)}</select>}</td><td className="p-2">{duplicate ? <span className="text-error">Duplicate in directory</span> : rowErrors.length ? <span className="text-error">{rowErrors.join(' ')}</span> : row.errors.some((error) => error.startsWith('Track')) ? <span className="text-error">Resolve track</span> : 'Ready to import'}</td></tr>; })}</tbody></table></div><button type="button" disabled={csvBusy || csvRows.every((row) => row.errors.length || subjects.some((subject) => subject.name.trim().toLowerCase() === row.name.trim().toLowerCase() || (!!row.code && subject.code?.trim().toLowerCase() === row.code.toLowerCase())))} onClick={async () => { const ready = csvRows.filter((row) => !row.errors.length && !subjects.some((subject) => subject.name.trim().toLowerCase() === row.name.trim().toLowerCase() || (!!row.code && subject.code?.trim().toLowerCase() === row.code.toLowerCase()))); if (!ready.length) return; setCsvBusy(true); try { const response = await api.post('/subjects/import/csv', {subjects: ready.map((row) => ({rowNumber:row.rowNumber,name:row.name,code:row.code,stage:row.stage,academicTrackId:row.trackId}))}); const imported = response.data?.data?.imported?.length ?? 0; const duplicates = response.data?.data?.alreadyPresent?.length ?? 0; setCsvResult({imported,duplicates,processed:csvRows.length}); await fetchSubjects(); toast.success(`${imported} subjects imported${duplicates ? `, ${duplicates} duplicates skipped` : ''}.`); } catch (error) { const message = (error as {response?:{data?:{message?:string}}}).response?.data?.message ?? 'Subject import failed. Please review the rows and try again.'; toast.error(message); } finally { setCsvBusy(false); } }} className="mt-4 rounded-control bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:cursor-not-allowed disabled:opacity-50">{csvBusy ? <span className="inline-flex items-center gap-2"><Loader2 size={15} className="animate-spin"/>Importing…</span> : 'Import ready subjects'}</button></>}
              {csvResult && <div role="status" className="mt-4 rounded bg-surface-container p-3 text-sm">Import complete · {csvResult.processed} rows processed · {csvResult.imported} imported · {csvResult.duplicates} duplicates skipped · {csvRows.filter((row) => row.errors.length).length} invalid rows. <button type="button" className="ml-2 underline" onClick={() => setCsvOpen(false)}>Return to subjects</button></div>}
              {!csvRows.length && <div className="mt-3 inline-flex items-center gap-2 text-xs text-on-surface-variant"><FileUp size={14}/>Parsing runs in your browser; the server validates every submitted subject and track.</div>}
            </section>
          </div>
        )}
      </section>
    </MainLayout>
  );
};

export default Subjects;
