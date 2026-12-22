import { AlertTriangle } from "lucide-react";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

const SUBJECT_TONES: Record<string, string> = {
  Mathematics: "border-primary/20 bg-primary-container/60",
  English: "border-outline-variant bg-surface-container-low",
  Biology: "border-success/20 bg-success-container/60",
  Physics: "border-info/20 bg-info-container/60",
  Chemistry: "border-warning/20 bg-warning-container/60",
  History: "border-outline-variant bg-surface-container",
  Geography: "border-outline-variant bg-surface-container",
};

const ROOMS = ["A", "B", "C", "D", "E"];

const ROWS: { time: string; subjects: string[] }[] = [
  { time: "08:00", subjects: ["Mathematics", "English", "Biology", "History", "Physics"] },
  { time: "09:00", subjects: ["English", "Chemistry", "Mathematics", "Geography", "English"] },
  { time: "10:00", subjects: ["Biology", "Mathematics", "English", "Physics", "Chemistry"] },
  { time: "11:00", subjects: ["Physics", "Biology", "Chemistry", "Mathematics", "History"] },
];

// One deliberate clash so the preview shows what ClassGrid catches.
const CONFLICT = { row: 2, column: 4 };

const TimetablePreview = () => (
  <figure
    aria-label="Preview of a weekly school timetable with one room clash flagged"
    className="enter-fade m-0 w-full overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-md shadow-primary/5"
  >
    <div className="flex items-center justify-between gap-space-md border-b border-outline-variant px-space-lg py-space-md sm:px-space-xl">
      <div>
        <p className="text-sm font-semibold text-on-surface">Senior secondary</p>
        <p className="mt-0.5 text-xs text-on-surface-variant">Weekly timetable, Term 2</p>
      </div>
      <span className="inline-flex items-center gap-space-xs rounded-full bg-warning-container px-space-md py-space-xs text-xs font-medium text-on-warning-container">
        <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
        Draft
      </span>
    </div>

    <div
      role="region"
      aria-label="Timetable grid, scrolls sideways on small screens"
      tabIndex={0}
      className="overflow-x-auto p-space-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-space-lg"
    >
      <div className="grid min-w-[36rem] grid-cols-[3.5rem_repeat(5,minmax(0,1fr))] gap-1.5">
        <div />
        {DAYS.map((day) => (
          <div
            key={day}
            className="pb-space-xs text-center text-xs font-medium text-on-surface-variant"
          >
            {day}
          </div>
        ))}

        {ROWS.map(({ time, subjects }, rowIndex) => (
          <div key={time} className="contents">
            <div className="flex items-center font-mono text-xs tabular-nums text-on-surface-variant">
              {time}
            </div>
            {subjects.map((subject, columnIndex) => {
              const isConflict = rowIndex === CONFLICT.row && columnIndex === CONFLICT.column;
              return (
                <div
                  key={`${time}-${columnIndex}`}
                  className={`min-h-16 rounded-md border p-space-sm ${
                    isConflict
                      ? "border-error/40 bg-error-container text-on-error-container"
                      : SUBJECT_TONES[subject]
                  }`}
                >
                  <p
                    className={`text-xs font-medium leading-tight ${
                      isConflict ? "" : "text-on-surface"
                    }`}
                  >
                    {subject}
                  </p>
                  {isConflict ? (
                    <p className="mt-1 flex items-center gap-1 text-xs">
                      <AlertTriangle size={12} aria-hidden="true" />
                      Room clash
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-on-surface-variant">
                      Room {ROOMS[(rowIndex + columnIndex) % ROOMS.length]}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>

    <figcaption className="flex items-center gap-space-sm border-t border-outline-variant bg-surface-container-low px-space-lg py-space-md text-xs text-on-surface-variant">
      <AlertTriangle size={14} className="shrink-0 text-error" aria-hidden="true" />
      1 clash found on Friday at 10:00. Fix it before you publish.
    </figcaption>
  </figure>
);

export default TimetablePreview;
