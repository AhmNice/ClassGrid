import { Pencil, Trash2 } from "lucide-react";
import type { ISubject } from "../../interface/subject.interface";

const COLUMNS = ["Subject", "Level and track", "Periods / week", "Scheduling", "Status", "Actions"];
const ICON_BUTTON =
  "inline-flex size-9 items-center justify-center rounded-control transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const trackName = (s: ISubject) =>
  s.academicTrack?.name ??
  (s.classStage.includes("SS") && !s.classStage.includes("JSS") ? "General" : "—");

const restriction = (s: ISubject) =>
  s.restrictedTimeOfDay === "MORNING"
    ? "Morning only"
    : s.restrictedTimeOfDay === "AFTERNOON"
      ? "Afternoon only"
      : "No restriction";

type Props = {
  subjects: ISubject[];
  loading?: boolean;
  dimmed?: boolean;
  onEdit: (subject: ISubject) => void;
  onDelete: (subject: ISubject) => void;
};

const SubjectsTable = ({ subjects, loading, dimmed, onEdit, onDelete }: Props) => (
  <div
    role="region"
    aria-label="Subjects table"
    aria-busy={loading || dimmed}
    tabIndex={0}
    className="overflow-x-auto rounded-xl border border-outline-variant/40 bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <table className={`w-full min-w-[46rem] text-left text-sm transition-opacity motion-reduce:transition-none ${dimmed ? "opacity-60" : ""}`}>
      <caption className="sr-only">School subjects and their weekly teaching requirements</caption>
      <thead className="border-b border-outline-variant/40 bg-surface-container-low text-xs text-on-surface-variant">
        <tr>
          {COLUMNS.map((label) => (
            <th key={label} scope="col" className={`px-space-lg py-space-sm font-medium ${label === "Actions" ? "text-right" : ""}`}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-outline-variant/25">
        {loading
          ? Array.from({ length: 5 }, (_, row) => (
              <tr key={row} aria-hidden="true">
                {COLUMNS.map((label) => (
                  <td key={label} className="px-space-lg py-space-lg">
                    <div className="h-3 w-full max-w-28 rounded bg-surface-container-high motion-safe:animate-pulse" />
                  </td>
                ))}
              </tr>
            ))
          : subjects.map((s) => (
              <tr key={s.id} className="text-on-surface transition-colors hover:bg-surface-container-low">
                <th scope="row" className="px-space-lg py-space-md font-medium">
                  {s.name}
                  <span className="block font-mono text-xs font-normal text-on-surface-variant">{s.code ?? "No code"}</span>
                </th>
                <td className="px-space-lg py-space-md">
                  <span className="rounded border border-outline-variant/50 px-1.5 py-0.5 font-mono text-xs">{s.classStage.join(", ")}</span>
                  <span className="ml-space-sm text-on-surface-variant">{trackName(s)}</span>
                </td>
                <td className="px-space-lg py-space-md font-mono tabular-nums">{s.defaultPeriodsPerWeek ?? "—"}</td>
                <td className="px-space-lg py-space-md text-on-surface-variant">{restriction(s)}</td>
                <td className="px-space-lg py-space-md">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span aria-hidden="true" className={`size-1.5 rounded-full ${s.isActive ? "bg-success" : "bg-on-surface-variant/50"}`} />
                    {s.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-space-md py-space-sm text-right">
                  <button type="button" onClick={() => onEdit(s)} aria-label={`Edit ${s.name}`} className={`${ICON_BUTTON} text-on-surface-variant hover:bg-surface-container hover:text-on-surface`}>
                    <Pencil size={15} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => onDelete(s)} aria-label={`Delete ${s.name}`} className={`${ICON_BUTTON} text-on-surface-variant hover:bg-error-container hover:text-on-error-container`}>
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
      </tbody>
    </table>
    {loading && <span role="status" className="sr-only">Loading subjects…</span>}
  </div>
);

export default SubjectsTable;
