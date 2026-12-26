import { useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export type ExportRequest = { includeTeachers: boolean } & (
  | { scope: "master"; stage?: string; format: "pdf" | "excel" }
  | { scope: "class"; classArmId: string; format: "pdf" | "excel" }
);

type Props = {
  classes: { id: string; label: string; stage?: string }[];
  /** The stage filtering the master grid, preselected for master export. */
  currentStage?: string;
  /** The class currently on screen, preselected when the panel opens. */
  currentClassId?: string;
  onExport: (request: ExportRequest) => void | Promise<void>;
};

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const CHOICE =
  "flex flex-1 cursor-pointer items-center gap-space-sm rounded-lg border border-outline-variant px-space-md py-space-sm text-sm has-[:checked]:border-primary has-[:checked]:bg-surface-container";

function ExportDialog({
  classes,
  currentClassId,
  currentStage,
  onExport,
  onClose,
}: Props & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [scope, setScope] = useState<"master" | "class">(
    currentClassId ? "class" : "master",
  );
  const [classArmId, setClassArmId] = useState(currentClassId ?? "");
  const [stage, setStage] = useState(currentStage ?? "");
  const stages = [
    ...new Set(classes.flatMap((c) => (c.stage ? [c.stage] : []))),
  ].sort();
  const [format, setFormat] = useState<"pdf" | "excel">("pdf");
  const [includeTeachers, setIncludeTeachers] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await onExport(
        scope === "master"
          ? { scope, stage: stage || undefined, format, includeTeachers }
          : { scope, classArmId, format, includeTeachers },
      );
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Export failed. Please try again.",
      );
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="export-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-outline-variant/40 bg-surface p-space-xl text-on-surface shadow-xl backdrop:bg-black/50"
    >
      <h2 id="export-title" className="text-lg font-semibold">
        Export timetable
      </h2>

      <fieldset className="mt-space-lg" disabled={busy}>
        <legend className="mb-space-sm text-sm font-medium">
          What to export
        </legend>
        <div className="flex gap-space-sm">
          {(
            [
              ["master", "Master timetable"],
              ["class", "Single class"],
            ] as const
          ).map(([value, text]) => (
            <label key={value} className={CHOICE}>
              <input
                type="radio"
                name="scope"
                checked={scope === value}
                onChange={() => setScope(value)}
              />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      {scope === "master" && stages.length > 0 && (
        <label className="mt-space-lg block text-sm font-medium">
          Class stage{" "}
          <span className="font-normal text-on-surface-variant">
            (optional)
          </span>
          <select
            value={stage}
            disabled={busy}
            onChange={(e) => setStage(e.target.value)}
            className={`mt-space-xs block w-full rounded-control border border-outline-variant bg-surface px-space-md py-space-sm font-normal ${FOCUS}`}
          >
            <option value="">All stages</option>
            {stages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}

      {scope === "class" && (
        <label className="mt-space-lg block text-sm font-medium">
          Class
          <select
            value={classArmId}
            disabled={busy}
            onChange={(e) => setClassArmId(e.target.value)}
            className={`mt-space-xs block w-full rounded-control border border-outline-variant bg-surface px-space-md py-space-sm font-normal ${FOCUS}`}
          >
            <option value="" disabled>
              Select a class
            </option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      )}

      <fieldset className="mt-space-lg" disabled={busy}>
        <legend className="mb-space-sm text-sm font-medium">Format</legend>
        <div className="flex gap-space-sm">
          {(
            [
              ["pdf", "PDF"],
              ["excel", "Excel"],
            ] as const
          ).map(([value, text]) => (
            <label key={value} className={CHOICE}>
              <input
                type="radio"
                name="format"
                checked={format === value}
                onChange={() => setFormat(value)}
              />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-space-lg flex cursor-pointer items-center gap-space-sm text-sm">
        <input
          type="checkbox"
          checked={includeTeachers}
          disabled={busy}
          onChange={(e) => setIncludeTeachers(e.target.checked)}
          className={`size-4 accent-primary ${FOCUS}`}
        />
        Include teachers’ names
      </label>

      {error && (
        <p
          role="alert"
          className="mt-space-lg rounded-control bg-error-container p-space-md text-sm text-on-error-container"
        >
          {error}
        </p>
      )}

      <div className="mt-space-xl flex justify-end gap-space-sm">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className={`rounded-control px-space-lg py-space-sm text-sm font-medium hover:bg-surface-container ${FOCUS}`}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy || (scope === "class" && !classArmId)}
          className={`inline-flex items-center gap-space-xs rounded-control bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary disabled:opacity-50 ${FOCUS}`}
        >
          {busy && (
            <Loader2
              size={15}
              aria-hidden="true"
              className="motion-safe:animate-spin"
            />
          )}
          {busy ? "Exporting…" : "Export"}
        </button>
      </div>
    </dialog>
  );
}

const TimetableExportButton = ({
  onExport = () => void toast("Export is not implemented yet."),
  ...props
}: Omit<Props, "onExport"> & { onExport?: Props["onExport"] }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`inline-flex h-9 cursor-pointer items-center gap-space-xs rounded-sm border border-outline-variant px-space-md text-sm font-medium text-on-surface transition-colors hover:bg-surface-container ${FOCUS}`}
      >
        <Download size={16} aria-hidden="true" />
        Export
      </button>
      {open && (
        <ExportDialog
          {...props}
          onExport={onExport}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};

export default TimetableExportButton;
