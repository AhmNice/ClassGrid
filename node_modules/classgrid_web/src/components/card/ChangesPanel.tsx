interface ChangesPanelProps {
  addedKeys: string[];
  removedKeys: string[];
  isSaving: boolean;
  save: () => void;
  discard: () => void;
  showRemove?: boolean;
}
const BUTTON =
  "inline-flex cursor-pointer items-center justify-center rounded-sm px-space-lg py-space-sm text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

const ChangesPanel = ({
  addedKeys,
  removedKeys,
  isSaving,
  save,
  discard,
  showRemove = true,
}: ChangesPanelProps) => {
  return (
    <div
      role="region"
      aria-label="Unsaved changes"
      className="sticky bottom-space-md z-10 flex flex-wrap items-center justify-between gap-space-sm rounded-sm border border-outline-variant bg-surface p-space-md shadow-lg"
    >
      <p aria-live="polite" className="text-sm text-on-surface">
        <span className="font-medium">Unsaved changes:</span>{" "}
        <span className="font-mono text-xs">
          {addedKeys.length} added · {showRemove ? `${removedKeys.length} removed` : ""}
        </span>
      </p>

      <div className="flex gap-space-sm">
        <button
          type="button"
          onClick={discard}
          disabled={isSaving}
          className={`${BUTTON} text-on-surface hover:bg-surface-container`}
        >
          Discard
        </button>
        <button
          type="button"
          onClick={save}
          disabled={isSaving}
          className={`${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`}
        >
          {isSaving ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
};

export default ChangesPanel;
