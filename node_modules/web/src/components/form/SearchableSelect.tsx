// components/form/SearchableSelect.tsx
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

interface Option {
  value: string;
  label: string;
  /** Extra text matched against the query, e.g. a staff code. */
  hint?: string;
}

interface SearchableSelectProps {
  label: string;
  placeholder?: string;
  searchPlaceholder?: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  /** Optional message when there are no options at all. */
  emptyMessage?: string;
}

const SearchableSelect = ({
  label,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  options,
  value,
  onChange,
  emptyMessage = "No matches.",
}: SearchableSelectProps) => {
  const uid = useId();
  const labelId = `${uid}-label`;
  const valueId = `${uid}-value`;
  const listboxId = `${uid}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = `${o.label} ${o.hint ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  // Focus the search input when the popup is mounted.
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const closeAndFocusTrigger = () => {
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const openList = () => {
    setQuery("");
    setActiveIdx(0);
    setOpen(true);
  };

  const choose = (opt: Option) => {
    onChange(opt.value);
    closeAndFocusTrigger();
  };

  const clear = () => {
    onChange("");
    closeAndFocusTrigger();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === "Home" && filtered.length > 0) {
      e.preventDefault();
      setActiveIdx(0);
    } else if (e.key === "End" && filtered.length > 0) {
      e.preventDefault();
      setActiveIdx(filtered.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = filtered[activeIdx];
      if (opt) choose(opt);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeAndFocusTrigger();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1">
      <span
        id={labelId}
        className="text-[11px] font-medium text-on-surface-variant"
      >
        {label}
      </span>

      <div className="flex items-center gap-1">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-labelledby={`${labelId} ${valueId}`}
          onClick={() => (open ? setOpen(false) : openList())}
          className="flex h-8 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded border border-outline-variant/40 bg-surface-container px-2 text-left text-xs text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            id={valueId}
            className={
              selected ? "truncate" : "truncate text-on-surface-variant"
            }
          >
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>

        {selected && (
          <button
            type="button"
            onClick={clear}
            aria-label={`Clear ${label}`}
            className="grid h-8 w-8 shrink-0 place-items-center rounded text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded border border-outline-variant/40 bg-surface shadow-lg">
          {/* Search input */}
          <div className="relative border-b border-outline-variant/40 p-1.5">
            <Search
              size={12}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIdx(
                  e.target.value
                    ? 0
                    : selected
                      ? options.findIndex((o) => o.value === value)
                      : 0,
                );
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              role="combobox"
              aria-label={`Search ${label}`}
              aria-controls={listboxId}
              aria-expanded={open}
              aria-autocomplete="list"
              aria-activedescendant={
                filtered[activeIdx] ? `${uid}-option-${activeIdx}` : undefined
              }
              className="w-full rounded bg-surface-container py-1.5 pl-7 pr-2 text-xs text-on-surface placeholder:text-on-surface-variant/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Options */}
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={labelId}
            className="max-h-56 overflow-auto"
          >
            {filtered.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIdx;
              return (
                <li
                  id={`${uid}-option-${idx}`}
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => choose(opt)}
                  className={[
                    "flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-xs",
                    isActive ? "bg-surface-container-high" : "",
                    isSelected ? "font-medium text-primary" : "text-on-surface",
                  ].join(" ")}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <span aria-hidden="true">✓</span>}
                </li>
              );
            })}
          </ul>
          {filtered.length === 0 && (
            <p
              role="status"
              className="px-3 py-2 text-xs text-on-surface-variant"
            >
              {options.length === 0 ? emptyMessage : "No matches."}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
