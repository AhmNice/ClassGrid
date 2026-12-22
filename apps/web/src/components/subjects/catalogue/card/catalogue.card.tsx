import { useId } from "react";
import type { SubjectCatalogue } from "../catalogue.types.ts";

interface SubjectCatalogueCardProps {
  subject: SubjectCatalogue;
  selected: boolean;
  onSelect: (subject: SubjectCatalogue) => void;
  isImported?: boolean;
}

const SubjectCatalogueCard = ({
  subject,
  selected,
  onSelect,
  isImported = false,
}: SubjectCatalogueCardProps) => {
  const checkboxId = useId();
  const isDisabled = !subject.isActive || isImported;
  const description =
    subject.description?.trim() || "No description available.";

  return (
    <label
      htmlFor={checkboxId}
      className={[
        "flex h-full cursor-pointer flex-col gap-space-sm rounded-sm border p-space-md text-left transition-colors",
        "focus-within:outline-none focus-within:ring-2 focus-within:ring-ring",
        selected
          ? "border-primary bg-primary-container/20"
          : "border-outline-variant/50 bg-surface hover:border-primary/60",
        isDisabled ? "cursor-not-allowed opacity-70" : "",
      ].join(" ")}
    >
      <span className="flex items-start justify-between gap-space-sm">
        <span className="min-w-0">
          <span
            role="heading"
            aria-level={3}
            className="block truncate font-heading text-base font-semibold text-on-surface"
          >
            {subject.name}
          </span>
          <span className="mt-space-xs block font-mono text-xs text-on-surface-variant">
            {subject.code ?? "No subject code"}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-space-xs">
          {isImported && (
            <span className="rounded-full bg-success-container px-space-sm py-space-xs text-xs font-medium text-on-success-container">
              Added
            </span>
          )}
          {!subject.isActive && (
            <span className="rounded-full bg-surface-container px-space-sm py-space-xs text-xs font-medium text-on-surface-variant">
              Inactive
            </span>
          )}
          <input
            id={checkboxId}
            type="checkbox"
            checked={selected}
            disabled={isDisabled}
            aria-label={`Select ${subject.name}`}
            onChange={() => onSelect(subject)}
            className="h-4 w-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
          />
        </span>
      </span>

      <span className="line-clamp-2 min-h-10 text-sm leading-relaxed text-on-surface-variant">
        {description}
      </span>

      <span className="mt-auto flex flex-wrap items-center gap-space-xs">
        <span className="rounded-full bg-primary-container px-space-sm py-space-xs text-xs font-medium text-on-primary-container">
          {subject.stage}
        </span>
        {subject.stage === "SS" && (
          <span className="rounded-full bg-surface-container px-space-sm py-space-xs text-xs font-medium text-on-surface">
            {subject.suggestedTrack?.trim() || "General"}
          </span>
        )}
      </span>
    </label>
  );
};

export default SubjectCatalogueCard;
