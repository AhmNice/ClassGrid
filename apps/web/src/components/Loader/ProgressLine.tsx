interface ProgressLineProps {
  /** Progress from 0 to 100. Values outside the range are clamped. */
  value: number;
  /** Switches the fill from primary to success. */
  complete?: boolean;
  /** Accessible name for the progress bar. */
  label?: string;
  /** Optional: extra className, for example "rounded-full" when used standalone. */
  className?: string;
}

/**
 * A 2px progress hairline. It has no radius so it sits flush against the top
 * edge of a card; pass `rounded-full` if you use it on its own.
 */
const ProgressLine = ({
  value,
  complete = false,
  label = "Progress",
  className,
}: ProgressLineProps) => {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={[
        "h-0.5 w-full overflow-hidden bg-border-subtle",
        className ?? "",
      ].join(" ")}
    >
      <div
        className={[
          "h-full transition-[width,background-color] duration-300 ease-out motion-reduce:transition-none",
          complete ? "bg-success" : "bg-primary",
        ].join(" ")}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

export default ProgressLine;
