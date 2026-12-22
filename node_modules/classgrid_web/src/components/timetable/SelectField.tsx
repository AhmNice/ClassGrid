export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  label: string; // used as aria-label and placeholder
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const SelectField = ({
  label,
  options,
  value,
  onChange,
  placeholder,
  disabled = false,
}: SelectFieldProps) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    aria-label={label}
    disabled={disabled}
    className="h-9 w-full min-w-0 max-w-48 rounded-sm border border-outline-variant/40 bg-surface-container px-space-sm text-xs text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
  >
    <option value="">{placeholder ?? `Select ${label.toLowerCase()}…`}</option>
    {options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ))}
  </select>
);

export default SelectField;
