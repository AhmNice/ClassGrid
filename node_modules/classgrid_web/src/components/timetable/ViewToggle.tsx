export type EditorView = "class" | "master";

const OPTIONS: { value: EditorView; label: string }[] = [
  { value: "class", label: "Class view" },
  { value: "master", label: "Master grid" },
];

interface ViewToggleProps {
  value: EditorView;
  onChange: (view: EditorView) => void;
}

const ViewToggle = ({ value, onChange }: ViewToggleProps) => (
  <div
    role="group"
    aria-label="Timetable view"
    className="inline-flex shrink-0 rounded-sm border border-border bg-surface p-1"
  >
    {OPTIONS.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(opt.value)}
          className={`h-8 cursor-pointer rounded-sm px-space-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none ${
            active
              ? "bg-primary text-on-primary"
              : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export default ViewToggle;
