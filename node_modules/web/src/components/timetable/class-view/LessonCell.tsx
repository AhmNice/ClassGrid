import { PlusCircle } from "lucide-react";

export interface LessonData {
  id: string;
  assignmentId: string;
  teacherId: string;
  subject: { name: string; code: string | null };
  teacher: { name: string; staffCode: string | null };
}

interface LessonCellProps {
  data?: LessonData;
  highlightType?: "ERROR" | "CONFLICT";
  highlightMessage?: string;
  /** Used for the accessible label, e.g. "Monday, P2". */
  slotLabel: string;
  /** Called when an empty slot is clicked. Omit for a read-only grid. */
  onClick?: () => void;
  /** Called when a filled slot is clicked (edit / remove). */
  onEntryClick?: (entry: LessonData) => void;
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

const LessonCell = ({
  data,
  highlightType,
  highlightMessage,
  slotLabel,
  onClick,
  onEntryClick,
}: LessonCellProps) => (
  <td
    className={`h-16 min-w-28 border-l border-outline-variant/40 p-0 align-middle ${
      highlightType === "CONFLICT"
        ? "bg-warning-container/40 ring-2 ring-inset ring-warning"
        : highlightType === "ERROR"
          ? "bg-error-container/40 ring-2 ring-inset ring-error"
          : ""
    }`}
    title={highlightMessage}
  >
    {data ? (
      <EntryContent
        data={data}
        slotLabel={slotLabel}
        onEntryClick={onEntryClick}
      />
    ) : onClick ? (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Add lesson, ${slotLabel}`}
        className={`group flex h-16 w-full cursor-pointer items-center justify-center text-on-surface-variant/40 transition-colors hover:bg-primary-container/40 hover:text-primary motion-reduce:transition-none ${FOCUS}`}
      >
        <PlusCircle size={14} strokeWidth={2} aria-hidden="true" />
      </button>
    ) : (
      <div
        aria-hidden="true"
        className="flex h-16 items-center justify-center text-xs text-on-surface-variant/30"
      >
        ·
      </div>
    )}
  </td>
);

const EntryContent = ({
  data,
  slotLabel,
  onEntryClick,
}: {
  data: LessonData;
  slotLabel: string;
  onEntryClick?: (entry: LessonData) => void;
}) => {
  const body = (
    <>
      <span className="flex max-w-full items-center gap-space-xs">
        <span className="truncate text-xs font-medium text-on-surface">
          {data.subject.name}
        </span>
        {data.subject.code && (
          <span className="shrink-0 rounded-sm bg-surface-container px-space-xs font-mono text-[10px] text-on-surface-variant">
            {data.subject.code}
          </span>
        )}
      </span>
      <span className="max-w-full truncate text-[11px] text-on-surface-variant">
        {data.teacher.name}
      </span>
    </>
  );

  const base =
    "flex h-16 w-full flex-col items-center justify-center gap-0.5 bg-primary-container/30 px-space-sm text-center";

  return onEntryClick ? (
    <button
      type="button"
      onClick={() => onEntryClick(data)}
      aria-label={`${data.subject.name}, ${data.teacher.name}, ${slotLabel}`}
      className={`${base} cursor-pointer transition-colors hover:bg-primary-container/60 motion-reduce:transition-none ${FOCUS}`}
    >
      {body}
    </button>
  ) : (
    <div className={base}>{body}</div>
  );
};

export default LessonCell;
