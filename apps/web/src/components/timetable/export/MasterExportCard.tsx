import { useState } from "react";
import { Download, FileSpreadsheet, Loader2 } from "lucide-react";

const ALL_STAGES = "ALL";

export type MasterExportOptions = {
  stage: string;
  includeTeachers: boolean;
};

type Props = {
  stages: string[];
  disabled: boolean;
  onExport: (options: MasterExportOptions) => Promise<void>;
};

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const MasterExportCard = ({ stages, disabled, onExport }: Props) => {
  const [stage, setStage] = useState(ALL_STAGES);
  const [includeTeachers, setIncludeTeachers] = useState(true);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await onExport({ stage, includeTeachers });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="master-export-title"
      className="overflow-hidden rounded-xl border border-outline-variant/40 bg-surface"
    >
      <header className="flex items-start gap-space-md p-space-xl">
        <FileSpreadsheet
          size={20}
          aria-hidden="true"
          className="mt-0.5 text-primary"
        />
        <div>
          <h2
            id="master-export-title"
            className="font-semibold text-on-surface"
          >
            Master grid
          </h2>
          <p className="text-sm text-on-surface-variant">
            The complete timetable for every class, as a PDF.
          </p>
        </div>
      </header>

      <div className="divide-y divide-outline-variant/30 border-t border-outline-variant/30">
        <fieldset
          disabled={busy}
          className="flex flex-wrap items-center justify-between gap-space-md px-space-xl py-space-lg"
        >
          <legend className="sr-only">Class stage</legend>
          <span
            aria-hidden="true"
            className="text-sm font-medium text-on-surface"
          >
            Class stage
          </span>
          <div className="flex gap-1 rounded-lg border border-outline-variant/40 bg-surface-container-low p-1">
            {[ALL_STAGES, ...stages].map((value) => (
              <label key={value} className="cursor-pointer">
                <input
                  type="radio"
                  name="export-stage"
                  checked={stage === value}
                  onChange={() => setStage(value)}
                  className="peer sr-only"
                />
                <span className="block rounded-control px-3 py-1 text-xs font-medium text-on-surface-variant peer-checked:bg-surface peer-checked:text-on-surface peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                  {value === ALL_STAGES ? "All stages" : value}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-center justify-between gap-space-md px-space-xl py-space-lg">
          <span className="text-sm font-medium text-on-surface">
            Include teachers’ names
          </span>
          <input
            type="checkbox"
            checked={includeTeachers}
            disabled={busy}
            onChange={(e) => setIncludeTeachers(e.target.checked)}
            className={`size-4 accent-primary ${FOCUS}`}
          />
        </label>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-space-md border-t border-outline-variant/30 bg-surface-container-low px-space-xl py-space-md">
        <p className="text-xs text-on-surface-variant">
          {stage === ALL_STAGES ? "All stages" : stage} ·{" "}
          {includeTeachers ? "with" : "without"} teachers’ names · PDF
        </p>
        <button
          type="button"
          disabled={busy || disabled}
          onClick={() => void submit()}
          className={`inline-flex items-center gap-space-sm rounded-control bg-primary px-space-lg py-space-sm text-sm font-medium text-on-primary hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`}
        >
          {busy ? (
            <Loader2
              size={16}
              aria-hidden="true"
              className="motion-safe:animate-spin"
            />
          ) : (
            <Download size={16} aria-hidden="true" />
          )}
          {busy ? "Preparing PDF…" : "Export PDF"}
        </button>
      </footer>
    </section>
  );
};

export default MasterExportCard;
