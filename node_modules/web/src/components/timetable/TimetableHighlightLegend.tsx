export type HighlightKind = "error" | "conflict";

const HIGHLIGHTS: {
  kind: HighlightKind;
  label: string;
  dot: string;
  hint: string;
}[] = [
  {
    kind: "error",
    label: "Error",
    dot: "bg-error",
    hint: "Invalid entry, such as a missing teacher, teacher is not available",
  },
  {
    kind: "conflict",
    label: "Conflict",
    dot: "bg-warning",
    hint: "Double-booked teacher or class",
  },
];

const TimetableHighlightLegend = () => (
  <div
    role="note"
    aria-label="Timetable highlight legend"
    className="flex flex-wrap items-center gap-x-space-lg gap-y-space-sm rounded-md border border-outline-variant/40 bg-surface px-space-md py-space-sm text-xs text-on-surface-variant"
  >
    <span className="font-medium text-on-surface">Highlights</span>

    {HIGHLIGHTS.map((h) => (
      <span
        key={h.kind}
        className="inline-flex items-center gap-space-xs"
        title={h.hint}
      >
        <span aria-hidden="true" className={`size-2.5 rounded-full ${h.dot}`} />
        {h.label}
      </span>
    ))}

    <span className="ml-auto">
      Hover or focus a highlighted cell for details.
    </span>
  </div>
);

export default TimetableHighlightLegend;
