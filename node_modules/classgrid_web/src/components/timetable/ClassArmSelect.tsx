interface ClassArmOption {
  id: string;
  name?: string | null;
  className?: string | null;
}

interface ClassArmSelectProps {
  arms: ClassArmOption[];
  value: string;
  onChange: (id: string) => void;
}

const ClassArmSelect = ({ arms, value, onChange }: ClassArmSelectProps) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    aria-label="Class arm"
    className="h-9 w-full max-w-sm rounded-sm border border-outline-variant/40 bg-surface-container px-space-sm text-xs text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <option value="">Select a class arm…</option>
    {arms.map((arm) => (
      <option key={arm.id} value={arm.id}>
        {[arm.className, arm.name].filter(Boolean).join(" ")}
      </option>
    ))}
  </select>
);

export default ClassArmSelect;
