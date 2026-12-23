import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { Download, Library, Loader2, PlusCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../lib/axios";
import type { ISubject } from "../../interface/subject.interface";
import { useClassStore } from "../../store/class.store";
import { MAX_CSV_BYTES, MAX_CSV_ROWS, parseSubjectCsv, type CsvSubjectRow } from "../../utils/subjectCsv";

const TEMPLATE =
  "name,code,stage,track\nEnglish Studies,ENG,JSS,\nMathematics,MAT,JSS,\nBiology,BIO,SS,Science\nLiterature in English,LIT,SS,Arts\nEconomics,ECO,SS,Commercial\nEnglish Language,ENG,SS,\n";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const SECONDARY = `inline-flex items-center justify-center gap-2 rounded-control border border-outline-variant px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-container ${FOCUS}`;

const isTrackError = (e: string) => e.startsWith("Track not found") || e.startsWith("Track name is ambiguous");

const downloadTemplate = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([TEMPLATE], { type: "text/csv;charset=utf-8" }));
  link.download = "classgrid-subject-template.csv";
  link.click();
  URL.revokeObjectURL(link.href);
};

type Props = {
  subjects: ISubject[];
  onClose: () => void;
  onCreateOne: () => void;
  onImported: () => Promise<unknown>;
};

const ImportSubjectsModal = ({ subjects, onClose, onCreateOne, onImported }: Props) => {
  const tracks = useClassStore((s) => s.academicTracks);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<CsvSubjectRow[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ imported: number; duplicates: number } | null>(null);

  // A native modal dialog traps focus, makes the page inert and restores focus on close.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const isDuplicate = (row: CsvSubjectRow) =>
    subjects.some(
      (s) =>
        s.name.trim().toLowerCase() === row.name.trim().toLowerCase() ||
        (!!row.code && s.code?.trim().toLowerCase() === row.code.toLowerCase()),
    );
  const ready = rows.filter((row) => !row.errors.length && !isDuplicate(row));

  const reset = () => {
    setFile(null);
    setRows([]);
    setResult(null);
    setError(null);
    setInputKey((k) => k + 1);
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0];
    if (!next) return;
    setFile(next);
    setRows([]);
    setResult(null);
    setError(null);
    if (!next.name.toLowerCase().endsWith(".csv")) return setError("Choose a .csv file.");
    if (next.size > MAX_CSV_BYTES) return setError("CSV files must be 2 MB or smaller.");
    try {
      const parsed = parseSubjectCsv(await next.text(), tracks);
      if (parsed.length > MAX_CSV_ROWS) throw new Error("CSV files can contain at most 1,000 subject rows.");
      setRows(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the CSV file.");
    }
  };

  const changeTrack = (index: number, id: string) =>
    setRows((current) =>
      current.map((item, i) =>
        i === index
          ? {
              ...item,
              trackId: id || null,
              track: id ? (tracks.find((t) => t.id === id)?.name ?? "") : "",
              errors: item.errors.filter((e) => !isTrackError(e)),
            }
          : item,
      ),
    );

  const importRows = async () => {
    if (!ready.length) return;
    setBusy(true);
    setError(null);
    try {
      const response = await api.post("/subjects/import/csv", {
        subjects: ready.map((r) => ({ rowNumber: r.rowNumber, name: r.name, code: r.code, stage: r.stage, academicTrackId: r.trackId })),
      });
      const imported = response.data?.data?.imported?.length ?? 0;
      const duplicates = response.data?.data?.alreadyPresent?.length ?? 0;
      setResult({ imported, duplicates });
      await onImported();
    } catch (e) {
      setError(
        (e as { response?: { data?: { message?: string } } }).response?.data?.message ??
          "Subject import failed. Please review the rows and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="csv-import-title"
      aria-describedby="csv-import-description"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="m-auto max-h-[90vh] w-[calc(100%-1.5rem)] max-w-4xl overflow-hidden rounded-xl border border-outline-variant/40 bg-surface p-0 text-on-surface shadow-xl backdrop:bg-black/50"
    >
      <div className="flex max-h-[90vh] flex-col">
        <header className="flex items-start justify-between gap-space-lg border-b border-outline-variant/30 p-space-lg">
          <div>
            <h2 id="csv-import-title" className="text-lg font-semibold">Add subjects</h2>
            <p id="csv-import-description" className="text-sm text-on-surface-variant">Upload a CSV, pick from the catalogue, or create one.</p>
          </div>
          <button type="button" aria-label="Close" disabled={busy} onClick={onClose} className={`rounded-control p-2 hover:bg-surface-container disabled:opacity-50 ${FOCUS}`}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-space-lg overflow-y-auto p-space-lg">
          <div className="grid gap-space-sm sm:grid-cols-2">
            <Link to="/subjects/catalogue" className={SECONDARY}><Library size={16} aria-hidden="true" />Browse catalogue</Link>
            <button type="button" disabled={busy} onClick={onCreateOne} className={SECONDARY}><PlusCircle size={16} aria-hidden="true" />Create one subject</button>
          </div>

          <div className="rounded-lg border border-dashed border-outline-variant p-space-lg">
            <label htmlFor="subject-csv" className="text-sm font-medium">CSV file</label>
            <p id="subject-csv-help" className="text-xs text-on-surface-variant">
              Columns <code className="font-mono">name,code,stage,track</code>. Name and stage (JSS or SS) are required. Up to 2 MB and 1,000 rows.
            </p>
            <input key={inputKey} id="subject-csv" aria-describedby="subject-csv-help" type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => void handleFile(e)} className={`mt-space-md block w-full text-sm ${FOCUS}`} />
            <div className="mt-space-md flex flex-wrap gap-space-sm">
              <button type="button" onClick={downloadTemplate} className={SECONDARY}><Download size={16} aria-hidden="true" />Download template</button>
              {file && <button type="button" disabled={busy} onClick={reset} className={SECONDARY}>Clear {file.name}</button>}
            </div>
          </div>

          {error && <p role="alert" className="rounded-control bg-error-container p-space-md text-sm text-on-error-container">{error}</p>}

          {result ? (
            <p role="status" className="rounded-control bg-success-container p-space-md text-sm text-on-success-container">
              Import complete: {rows.length} rows processed, {result.imported} imported, {result.duplicates} duplicates skipped, {rows.filter((r) => r.errors.length).length} invalid.
            </p>
          ) : rows.length > 0 && (
            <div>
              <p className="mb-space-sm text-sm font-medium" aria-live="polite">
                {rows.length} rows: {ready.length} ready, {rows.length - ready.length} need attention
              </p>
              <div tabIndex={0} role="region" aria-label="CSV preview" className={`max-h-64 overflow-auto rounded-lg border border-outline-variant/40 ${FOCUS}`}>
                <table className="w-full min-w-[36rem] text-left text-sm">
                  <thead className="sticky top-0 bg-surface-container text-xs text-on-surface-variant">
                    <tr>{["Row", "Subject", "Code", "Stage", "Track", "Status"].map((h) => <th key={h} scope="col" className="p-2 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/25">
                    {rows.map((row, index) => {
                      const otherErrors = row.errors.filter((e) => !isTrackError(e));
                      const problem = isDuplicate(row) ? "Duplicate in directory" : otherErrors.length ? otherErrors.join(" ") : row.errors.length ? "Resolve track" : null;
                      return (
                        <tr key={row.rowNumber} className="align-top">
                          <td className="p-2 font-mono text-xs">{row.rowNumber}</td>
                          <td className="p-2">{row.name}</td>
                          <td className="p-2 font-mono text-xs">{row.code ?? "—"}</td>
                          <td className="p-2">{row.stage}</td>
                          <td className="p-2">
                            {row.stage === "JSS" ? "—" : (
                              <select aria-label={`Track for row ${row.rowNumber}`} disabled={busy} value={row.trackId ?? (row.track ? "__unresolved" : "")} onChange={(e) => changeTrack(index, e.target.value)} className={`max-w-40 rounded-control border border-outline-variant bg-surface p-1 ${FOCUS}`}>
                                <option value="">General</option>
                                {row.track && !row.trackId && <option value="__unresolved" disabled>{row.track} (unresolved)</option>}
                                {tracks.filter((t) => t.isActive).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                              </select>
                            )}
                          </td>
                          <td className={`p-2 ${problem ? "text-error" : ""}`}>{problem ?? "Ready to import"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-space-sm border-t border-outline-variant/30 p-space-lg">
          <p className="text-xs text-on-surface-variant">The server validates every submitted subject and track.</p>
          {result ? (
            <button type="button" onClick={() => { toast.success(`${result.imported} subjects imported.`); onClose(); }} className={SECONDARY}>Return to subjects</button>
          ) : (
            <button type="button" disabled={busy || !ready.length} onClick={() => void importRows()} className={`inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-on-primary disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`}>
              {busy && <Loader2 size={15} aria-hidden="true" className="motion-safe:animate-spin" />}
              {busy ? "Importing…" : ready.length ? `Import ${ready.length} ${ready.length === 1 ? "subject" : "subjects"}` : "Import subjects"}
            </button>
          )}
        </footer>
      </div>
    </dialog>
  );
};

export default ImportSubjectsModal;
