import {
  Archive,
  Clock,
  Copy,
  Eye,
  FileText,
  Globe,
  Layers,
  MoreHorizontal,
  Pencil,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type {
  ITimetableListItem,
  TimetableStatus,
} from "../../interface/timetable.interface";
import { formatDate, formatDateTime } from "../../utils/sessionUtils";

export type TimetableCardMode = "manage" | "select";

interface TimetableCardProps {
  timetable: ITimetableListItem;
  mode?: TimetableCardMode;

  /* ---------------------------- select mode ---------------------------- */
  /** Whether this card is the currently picked one (select mode only). */
  selected?: boolean;
  /** Called when the card body is clicked (select mode only). */
  onSelect?: (timetable: ITimetableListItem) => void;
  /** Draft → "Open editor" button in the footer. */
  onOpenEditor?: (timetable: ITimetableListItem) => void;
  /** Non-draft → "View timetable" button in the footer. */
  onViewReadOnly?: (timetable: ITimetableListItem) => void;

  /* ---------------------------- manage mode ---------------------------- */
  onView?: (timetable: ITimetableListItem) => void;
  onPublish?: (timetable: ITimetableListItem) => void;
  onArchive?: (timetable: ITimetableListItem) => void;
  onEdit?: (timetable: ITimetableListItem) => void;
  onDuplicate?: (timetable: ITimetableListItem) => void;
}

/* ------------------------------- constants ------------------------------- */

const STATUS_LABEL: Record<TimetableStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

const STATUS_PILL: Record<TimetableStatus, string> = {
  DRAFT: "bg-warning-container text-on-warning-container",
  PUBLISHED: "bg-success-container text-on-success-container",
  ARCHIVED: "bg-surface-container text-on-surface-variant",
};

const STATUS_DOT: Record<TimetableStatus, string> = {
  DRAFT: "bg-warning",
  PUBLISHED: "bg-success",
  ARCHIVED: "bg-outline",
};

const STATUS_BORDER: Record<TimetableStatus, string> = {
  DRAFT: "border-l-warning",
  PUBLISHED: "border-l-success",
  ARCHIVED: "border-l-outline-variant",
};

const BUTTON =
  "inline-flex cursor-pointer items-center justify-center gap-space-xs rounded-sm px-space-md py-space-xs text-sm font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60";

const BUTTON_OUTLINE = `${BUTTON} border border-outline-variant text-on-surface hover:bg-surface-container`;
const BUTTON_PRIMARY = `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`;

const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

/* ------------------------------ overflow menu ---------------------------- */

interface MenuItem {
  key: string;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  danger?: boolean;
}

const CardMenu = ({ items, label }: { items: MenuItem[]; label: string }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Close on outside click / Escape; focus the first item when opened.
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    panelRef.current
      ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
      ?.focus();

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Arrow-key navigation between items.
  const handlePanelKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const els = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]',
      ) ?? [],
    );
    const i = els.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      e.key === "ArrowDown"
        ? els[(i + 1) % els.length]
        : els[(i - 1 + els.length) % els.length];
    next?.focus();
  };

  if (items.length === 0) return null;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        // Stop the click reaching the card body — otherwise opening the
        // menu would also fire the card's "select" handler.
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => e.stopPropagation()}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        title="More actions"
        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm border border-outline-variant text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface motion-reduce:transition-none"
      >
        <MoreHorizontal size={16} aria-hidden="true" />
      </button>

      {open && (
        <div
          ref={panelRef}
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={handlePanelKeyDown}
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-full z-20 mt-space-xs w-44 rounded-[var(--card-radius)] border border-border bg-card-bg p-space-xs shadow-lg"
        >
          {items.map(
            ({ key, label: itemLabel, icon: Icon, onClick, danger }) => (
              <button
                key={key}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onClick();
                }}
                className={`flex w-full cursor-pointer items-center gap-space-sm rounded-sm px-space-sm py-space-sm text-left text-sm transition-colors focus-visible:outline-none motion-reduce:transition-none ${
                  danger
                    ? "text-error hover:bg-error-container/40 focus-visible:bg-error-container/40"
                    : "text-on-surface hover:bg-surface-container focus-visible:bg-surface-container"
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                {itemLabel}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------------------------- card --------------------------------- */

const TimetableCard = ({
  timetable,
  mode = "manage",
  selected = false,
  onSelect,
  onOpenEditor,
  onViewReadOnly,
  onView,
  onPublish,
  onArchive,
  onEdit,
  onDuplicate,
}: TimetableCardProps) => {
  const titleId = useId();

  const isDraft = timetable.status === "DRAFT";
  const isPublished = timetable.status === "PUBLISHED";
  const isArchived = timetable.status === "ARCHIVED";
  const isSelectMode = mode === "select";

  // Card body is a click target only when the caller wired up onSelect.
  const isInteractive = isSelectMode && !!onSelect;

  const relevantDate = isPublished
    ? timetable.publishedAt
    : isArchived
      ? timetable.archivedAt
      : timetable.updatedAt;

  const dateLabel = isPublished
    ? "Published"
    : isArchived
      ? "Archived"
      : "Updated";

  /*
   * Manage mode: keep the footer to one or two buttons and move the rest
   * into the ⋯ menu.
   *   Draft      → [Edit] [Publish]   menu: View, Duplicate
   *   Published  → [View]             menu: Duplicate, Archive
   *   Archived   → [View]             menu: Duplicate
   */
  const menuItems: MenuItem[] = [];

  if (isDraft && onView) {
    menuItems.push({
      key: "view",
      label: "View",
      icon: Eye,
      onClick: () => onView(timetable),
    });
  }
  if (onDuplicate) {
    menuItems.push({
      key: "duplicate",
      label: "Duplicate",
      icon: Copy,
      onClick: () => onDuplicate(timetable),
    });
  }
  if (isPublished && onArchive) {
    menuItems.push({
      key: "archive",
      label: "Archive",
      icon: Archive,
      onClick: () => onArchive(timetable),
      danger: true,
    });
  }

  /* --------------------------- shared content ---------------------------- */

  const content = (
    <>
      {/* Header */}
      <header className="flex items-start justify-between gap-space-sm">
        <div className="min-w-0">
          <div className="flex items-center gap-space-sm">
            <h3
              id={titleId}
              className="truncate font-heading text-base font-semibold text-on-surface"
              title={timetable.name}
            >
              {timetable.name}
            </h3>
            <span className="shrink-0 rounded-sm bg-surface-container px-space-xs py-0.5 font-mono text-[10px] font-medium text-on-surface-variant">
              v{timetable.version}
            </span>
            {isInteractive && selected && (
              <span
                aria-hidden="true"
                className="grid size-4 shrink-0 place-items-center rounded-full bg-primary text-on-primary"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-2.5"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            )}
          </div>

          {timetable.basedOnId && (
            <p className="mt-space-xs text-xs text-on-surface-variant">
              Based on another version
            </p>
          )}
        </div>

        <span
          className={[
            "inline-flex shrink-0 items-center gap-space-xs rounded-full px-space-sm py-0.5 text-xs font-medium",
            STATUS_PILL[timetable.status],
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${STATUS_DOT[timetable.status]}`}
          />
          {STATUS_LABEL[timetable.status]}
        </span>
      </header>

      {/* Meta: one compact row */}
      <dl className="flex flex-wrap items-center gap-x-space-lg gap-y-space-xs text-xs text-on-surface-variant">
        <div className="flex items-center gap-space-xs">
          <Layers size={14} aria-hidden="true" />
          <dt className="sr-only">Entries</dt>
          <dd>
            <span className="font-mono font-medium text-on-surface">
              {timetable.entriesCount}
            </span>{" "}
            {timetable.entriesCount === 1 ? "entry" : "entries"}
          </dd>
        </div>

        <div
          className="flex items-center gap-space-xs"
          title={
            isPublished && timetable.publishedAt
              ? `Published ${formatDateTime(timetable.publishedAt)}`
              : undefined
          }
        >
          <Clock size={14} aria-hidden="true" />
          <dt className="sr-only">{dateLabel}</dt>
          <dd>
            {dateLabel}{" "}
            <span className="font-mono text-on-surface">
              {formatDate(relevantDate)}
            </span>
          </dd>
        </div>
      </dl>

      {/* Footer */}
      {isSelectMode ? (
        <footer
          className="mt-auto flex items-center justify-end gap-space-sm border-t border-border pt-space-md"
          // The footer lives inside a clickable card. Clicks on the buttons
          // should call the button handlers only, not also fire onSelect.
          onClick={(e) => {
            if (isInteractive) e.stopPropagation();
          }}
          onKeyDown={(e) => {
            if (isInteractive) e.stopPropagation();
          }}
        >
          {isDraft && onOpenEditor && (
            <button
              type="button"
              onClick={() => onOpenEditor(timetable)}
              className={BUTTON_PRIMARY}
            >
              <Pencil size={14} aria-hidden="true" />
              Open editor
            </button>
          )}

          {!isDraft && onViewReadOnly && (
            <button
              type="button"
              onClick={() => onViewReadOnly(timetable)}
              className={BUTTON_OUTLINE}
            >
              <Eye size={14} aria-hidden="true" />
              View timetable
            </button>
          )}
        </footer>
      ) : (
        <footer className="mt-auto flex items-center justify-end gap-space-sm border-t border-border pt-space-md">
          {isDraft && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(timetable)}
              className={BUTTON_OUTLINE}
            >
              <FileText size={14} aria-hidden="true" />
              Edit
            </button>
          )}

          {isDraft && onPublish && (
            <button
              type="button"
              onClick={() => onPublish(timetable)}
              className={BUTTON_PRIMARY}
            >
              <Globe size={14} aria-hidden="true" />
              Publish
            </button>
          )}

          {!isDraft && onView && (
            <button
              type="button"
              onClick={() => onView(timetable)}
              className={BUTTON_OUTLINE}
            >
              <Eye size={14} aria-hidden="true" />
              View
            </button>
          )}

          <CardMenu
            items={menuItems}
            label={`More actions for ${timetable.name}`}
          />
        </footer>
      )}
    </>
  );

  /* ------------------------------ outer shell ---------------------------- */

  const cardClasses = cx(
    "flex h-full flex-col gap-space-md rounded-sm border border-l-4 border-outline-variant/40 bg-surface p-space-lg transition-shadow motion-reduce:transition-none",
    STATUS_BORDER[timetable.status],
    // Shadow on hover only when the card participates in a selectable list.
    isSelectMode ? "" : "hover:shadow-md",
    isInteractive ? "cursor-pointer" : "",
    isInteractive && !selected ? "hover:bg-surface-container-low" : "",
    selected ? "ring-2 ring-primary bg-primary-container/20" : "",
  );

  // Select mode + onSelect → the whole card is a clickable picker.
  if (isInteractive) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-labelledby={titleId}
        onClick={() => onSelect!(timetable)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect!(timetable);
          }
        }}
        className={cx(
          cardClasses,
          "text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <article aria-labelledby={titleId} className={cardClasses}>
      {content}
    </article>
  );
};

export default TimetableCard;
