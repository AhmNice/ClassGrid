import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, Download, FileSpreadsheet, FileText, type LucideIcon } from "lucide-react";
import toast from "react-hot-toast";

export interface ExportOption {
  id: string;
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
}

const DEFAULT_OPTIONS: ExportOption[] = [
  { id: "pdf", label: "PDF (.pdf)", icon: FileText },
  { id: "excel", label: "Excel (.xlsx)", icon: FileSpreadsheet },
];

type Props = {
  options?: ExportOption[];
  onSelect?: (id: string) => void;
  label?: string;
  disabled?: boolean;
};

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const ExportMenu = ({
  options = DEFAULT_OPTIONS,
  onSelect = () => toast("Export is not implemented yet."),
  label = "Export",
  disabled,
}: Props) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const startAtEnd = useRef(false);
  const menuId = useId();

  const items = () =>
    Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? []);

  // Focus an item on open, and close on outside click.
  useEffect(() => {
    if (!open) return;
    const list = items();
    list[startAtEnd.current ? list.length - 1 : 0]?.focus();

    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    startAtEnd.current = e.key === "ArrowUp";
    setOpen(true);
  };

  const onMenuKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      return close();
    }
    if (e.key === "Tab") return setOpen(false);

    const list = items();
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    const next: Record<string, number> = {
      ArrowDown: (current + 1) % list.length,
      ArrowUp: (current - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    };
    if (e.key in next) {
      e.preventDefault();
      list[next[e.key]]?.focus();
    }
  };

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          startAtEnd.current = false;
          setOpen((o) => !o);
        }}
        onKeyDown={onTriggerKeyDown}
        className={`inline-flex h-9 cursor-pointer items-center gap-space-xs rounded-sm border border-outline-variant px-space-md text-sm font-medium text-on-surface transition-colors hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`}
      >
        <Download size={16} aria-hidden="true" />
        {label}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={`${label} options`}
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-40 mt-1 min-w-48 rounded-lg border border-outline-variant/40 bg-surface py-1.5 shadow-lg"
        >
          {options.map(({ id, label: text, icon: Icon, disabled: itemDisabled }) => (
            <button
              key={id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={itemDisabled}
              onClick={() => {
                close();
                onSelect(id);
              }}
              className="flex w-full cursor-pointer items-center gap-space-md whitespace-nowrap px-space-lg py-space-sm text-left text-sm text-on-surface hover:bg-surface-container focus-visible:bg-surface-container focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              {Icon && <Icon size={16} aria-hidden="true" className="text-on-surface-variant" />}
              {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExportMenu;
