import { useId, useState } from "react";
import type {
  ClassArmTeachingAssignmentData,
  SubjectWithTeachers,
} from "../../interface/Teaching-assignment.interface";

interface AssignmentListProps {
  data?: ClassArmTeachingAssignmentData | null;
  loading?: boolean;
  onSelect?: (subject: SubjectWithTeachers) => void;
  onDeselect?: () => void;
  selectedId?: string | null;
  /** Optional: start collapsed. Defaults to open. */
  defaultCollapsed?: boolean;
}

const SKELETON_ROWS = 3;

const teacherName = (t: {
  title: string | null;
  firstName: string;
  lastName: string;
}) => [t.title, t.firstName, t.lastName].filter(Boolean).join(" ");

const AssignmentList = ({
  data,
  onSelect,
  onDeselect,
  loading = false,
  selectedId = null,
  defaultCollapsed = false,
}: AssignmentListProps) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const panelId = useId();

  const subjects = data?.subjects ?? [];
  const classArmLabel = data
    ? [data.classArm.classLevel?.name, data.classArm.name]
        .filter(Boolean)
        .join(" ")
    : "";
  const assignedCount = subjects.filter(
    (s) => s.assignments[0]?.teacher,
  ).length;
  const hasGaps = subjects.length > 0 && assignedCount < subjects.length;

  /* ------------------------- collapsed: small box ------------------------- */
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        aria-expanded={false}
        aria-controls={panelId}
        title="Show subject teachers"
        className="relative inline-flex cursor-pointer items-center gap-space-sm rounded-[var(--card-radius)] border border-border bg-card-bg px-space-md py-space-sm text-xs font-medium text-on-surface shadow-md transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-surface-container-high motion-reduce:transition-none"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 text-primary"
        >
          <path d="M4 5h12M4 10h12M4 15h8" />
        </svg>
        <span>Subjects</span>
        {!loading && subjects.length > 0 && (
          <span className="rounded-full bg-primary-container px-space-sm py-0.5 text-[11px] tabular-nums text-on-primary-container">
            {assignedCount}/{subjects.length}
          </span>
        )}
        {!loading && hasGaps && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-card-bg bg-warning"
          />
        )}
      </button>
    );
  }

  /* ----------------------------- expanded panel ----------------------------- */
  return (
    <div
      id={panelId}
      className="relative flex w-full flex-col overflow-hidden rounded-[var(--card-radius)] border border-border bg-card-bg shadow-md"
      role="region"
      aria-label="Teacher subject assignments"
      aria-busy={loading}
    >
      {/* Header: one line */}
      <div className="flex items-center justify-between gap-space-sm border-b border-border bg-surface-container px-space-md py-space-sm">
        <div className="flex min-w-0 items-center gap-space-sm">
          <p className="truncate text-sm font-semibold text-primary">
            Subject Teachers
          </p>
          {classArmLabel && (
            <span className="shrink-0 rounded-full bg-primary-container px-space-sm py-0.5 text-[11px] font-medium text-on-primary-container">
              {classArmLabel}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-space-sm">
          {!loading && subjects.length > 0 && (
            <span className="text-[11px] tabular-nums text-on-surface-variant">
              {assignedCount}/{subjects.length} assigned
            </span>
          )}
          {selectedId && onDeselect && (
            <button
              type="button"
              onClick={onDeselect}
              className="cursor-pointer rounded-sm px-space-sm py-0.5 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-expanded={true}
            aria-controls={panelId}
            aria-label="Hide subject teachers"
            title="Hide"
            className="flex size-6 cursor-pointer items-center justify-center rounded-sm text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M5 12l5-5 5 5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="scrollable-container max-h-64 min-h-0">
        {loading ? (
          <ul role="presentation" className="flex flex-col">
            {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <li
                key={i}
                className="flex animate-pulse flex-col gap-1.5 border-b border-border px-space-md py-space-sm last:border-b-0 motion-reduce:animate-none"
              >
                <div className="h-3 w-1/2 rounded bg-surface-container-high" />
                <div className="h-2.5 w-1/3 rounded bg-surface-container-high" />
              </li>
            ))}
            <span className="sr-only">Loading assignments...</span>
          </ul>
        ) : subjects.length > 0 ? (
          <ul role="list" className="flex flex-col">
            {subjects.map((subject) => {
              const assignment = subject.assignments[0] ?? null;
              const teacher = assignment?.teacher ?? null;
              const isSelected = selectedId === subject.id;

              const content = (
                <>
                  <div className="flex items-center justify-between gap-space-sm">
                    <p className="truncate text-[13px] font-medium leading-tight text-on-surface">
                      {subject.name}
                    </p>
                    <span className="shrink-0 rounded-sm bg-surface-container px-space-xs font-mono text-[10px] font-medium text-on-surface-variant">
                      {subject.code}
                    </span>
                  </div>

                  <div className="flex items-center gap-space-xs text-[11px] leading-tight text-on-surface-variant">
                    {teacher ? (
                      <>
                        <span className="truncate">{teacherName(teacher)}</span>
                        {assignment && assignment.periodsPerWeek > 0 && (
                          <span className="shrink-0 tabular-nums">
                            · {assignment.periodsPerWeek}/wk
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="italic text-warning">
                        No teacher assigned
                      </span>
                    )}
                  </div>
                </>
              );

              return (
                <li
                  key={subject.id}
                  className="border-b border-border last:border-b-0"
                >
                  {onSelect ? (
                    <button
                      type="button"
                      onClick={() => onSelect(subject)}
                      aria-pressed={isSelected}
                      className={[
                        "flex w-full cursor-pointer flex-col gap-0.5 px-space-md py-space-sm text-left transition-colors motion-reduce:transition-none",
                        "focus-visible:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                        isSelected
                          ? "bg-primary-container/40 text-on-primary-container"
                          : "hover:bg-surface-container-low",
                      ].join(" ")}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex flex-col gap-0.5 px-space-md py-space-sm">
                      {content}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-space-md py-space-lg text-center text-xs text-on-surface-variant">
            No assignments found.
          </p>
        )}
      </div>
    </div>
  );
};

export default AssignmentList;
