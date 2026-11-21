import { CloudOff, FileText, Save } from "lucide-react";
import type { ChangeSummary } from "./useEntriesEditor.ts";
import { useNetworkStatus } from "../../hooks/useNetworkStatus.ts";

export type SaveMode = "save" | "draft" | "offline";

interface SaveBarProps {
  changes: ChangeSummary;
  saving: SaveMode | null;
  notice: { type: "success" | "error"; text: string } | null;
  /** When the edits were last stored locally, or null if never. */
  offlineSavedAt: number | null;
  onSave: (mode: SaveMode) => void;
  onDiscard: () => void;
}

const BUTTON =
  "inline-flex h-8 cursor-pointer items-center justify-center gap-space-xs rounded-sm px-space-md text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

const OUTLINE = `${BUTTON} border border-outline-variant text-on-surface hover:bg-surface-container`;
const PRIMARY = `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`;

const NETWORK = {
  online: { label: "Online", dot: "bg-success" },
  slow: { label: "Slow connection", dot: "bg-warning" },
  offline: { label: "Offline", dot: "bg-error" },
} as const;

const formatTime = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const SaveBar = ({
  changes,
  saving,
  notice,
  offlineSavedAt,
  onSave,
  onDiscard,
}: SaveBarProps) => {
  const dirty = changes.total > 0;
  const busy = saving !== null;

  // ASSUMPTION: returns "online" | "offline" | "slow"
  const network = useNetworkStatus();
  const isOffline = network === "offline";
  const isSlow = network === "slow";
  const net = NETWORK[network];

  const parts = [
    changes.added > 0 && `${changes.added} added`,
    changes.changed > 0 && `${changes.changed} changed`,
    changes.removed > 0 && `${changes.removed} removed`,
  ].filter(Boolean);

  const serverDisabled = !dirty || busy || isOffline;
  const serverTitle = isOffline
    ? "You're offline. Use Save offline instead."
    : undefined;

  return (
    <div className="flex flex-wrap items-center gap-space-md rounded-md border border-border bg-surface px-space-md py-space-sm">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-space-md gap-y-space-xs text-xs">
        <span className="flex min-w-0 items-center gap-space-sm">
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${dirty ? "bg-warning" : "bg-success"}`}
          />
          <span className="truncate text-on-surface">
            {dirty
              ? `Unsaved changes: ${parts.join(", ")}`
              : "All changes saved"}
          </span>
        </span>

        {/* Network status */}
        <span
          className="inline-flex shrink-0 items-center gap-space-xs rounded-full bg-surface-container px-space-sm py-0.5 text-[11px] text-on-surface-variant"
          title={`Connection: ${net.label}`}
        >
          <span
            aria-hidden="true"
            className={`size-1.5 rounded-full ${net.dot}`}
          />
          {net.label}
        </span>

        {/* Local copy exists but hasn't reached the server */}
        {dirty && offlineSavedAt && (
          <span className="shrink-0 text-on-surface-variant">
            Stored offline at {formatTime(offlineSavedAt)}, not synced
          </span>
        )}

        <span role="status" className="sr-only">
          {notice?.text}
        </span>
        {notice && (
          <span
            className={`truncate ${notice.type === "error" ? "text-error" : "text-success"}`}
          >
            {notice.text}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-space-sm">
        <button
          type="button"
          onClick={onDiscard}
          disabled={!dirty || busy}
          className={`${BUTTON} text-on-surface-variant hover:bg-surface-container`}
        >
          Discard
        </button>

        {(isOffline || isSlow) && (
          <button
            type="button"
            onClick={() => onSave("offline")}
            disabled={!dirty || busy}
            title="Keep your edits in this browser and sync later"
            className={isOffline ? PRIMARY : OUTLINE}
          >
            <CloudOff size={14} aria-hidden="true" />
            {saving === "offline" ? "Saving…" : "Save offline"}
          </button>
        )}

        <button
          type="button"
          onClick={() => onSave("draft")}
          disabled={serverDisabled}
          title={serverTitle}
          className={OUTLINE}
        >
          <FileText size={14} aria-hidden="true" />
          {saving === "draft" ? "Saving…" : "Save as draft"}
        </button>

        <button
          type="button"
          onClick={() => onSave("save")}
          disabled={serverDisabled}
          title={serverTitle}
          className={isOffline ? OUTLINE : PRIMARY}
        >
          <Save size={14} aria-hidden="true" />
          {saving === "save" ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
};

export default SaveBar;
