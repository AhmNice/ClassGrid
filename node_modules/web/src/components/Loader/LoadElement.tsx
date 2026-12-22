import ProgressLine from "./ProgressLine";
import StepStatusIcon from "./StepStatusIcon";

export interface LoadingState {
  /** Stable key for React list rendering. Defaults to `message`. */
  id?: string;
  message: string;
  loading: boolean;
}

interface LoadElementProps {
  /** List of named loading states to track. */
  states: LoadingState[];
  /** Optional heading above the list, for example "Getting things ready". */
  title?: string;
  /** Optional: extra className for the wrapper. */
  className?: string;
  /** Optional: size of the spinner / check icon (default 14). */
  size?: number;
}

const LoadElement = ({
  states,
  title,
  className,
  size = 14,
}: LoadElementProps) => {
  if (states.length === 0) return null;

  const total = states.length;
  const done = states.filter((s) => !s.loading).length;
  const percent = Math.round((done / total) * 100);
  const allDone = done === total;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!allDone}
      className={[
        "card mx-auto w-full max-w-xs overflow-hidden",
        className ?? "",
      ].join(" ")}
    >
      {/* Overall progress, flush with the top edge. The steps say what is happening. */}
      <ProgressLine
        value={percent}
        complete={allDone}
        label="Loading progress"
      />

      {title && (
        <div className="card-header flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm font-semibold text-text-primary">
            {title}
          </p>
          <span
            className={
              allDone
                ? "badge badge-success shrink-0"
                : "badge badge-neutral shrink-0"
            }
          >
            {allDone ? "Ready" : "In progress"}
          </span>
        </div>
      )}

      <ul className="card-body">
        {states.map((s, i) => {
          const key = s.id ?? `${s.message}-${i}`;
          const isLast = i === total - 1;

          return (
            <li
              key={key}
              aria-current={s.loading ? "step" : undefined}
              className="flex gap-3"
            >
              {/* Status marker, and the line down to the next step. */}
              <div className="flex flex-col items-center">
                <StepStatusIcon loading={s.loading} size={size} />
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={[
                      "my-1 w-px flex-1 transition-colors duration-150 motion-reduce:transition-none",
                      s.loading ? "bg-border" : "bg-success/40",
                    ].join(" ")}
                  />
                )}
              </div>

              <p
                className={[
                  "min-w-0 break-words pt-0.5 text-sm transition-colors duration-150 motion-reduce:transition-none",
                  isLast ? "" : "pb-4",
                  s.loading
                    ? "font-medium text-text-primary"
                    : "text-text-secondary",
                ].join(" ")}
              >
                {s.message}
                <span className="sr-only">
                  {s.loading ? " (loading)" : " (done)"}
                </span>
              </p>
            </li>
          );
        })}
      </ul>

      <div
        aria-hidden="true"
        className="card-footer flex items-center justify-between text-xs tabular-nums text-text-secondary"
      >
        <span>
          {done} of {total} ready
        </span>
        <span>{percent}%</span>
      </div>
    </div>
  );
};

export default LoadElement;
