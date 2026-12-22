import { School } from "lucide-react";
import { cx } from "./utils";

interface SidebarWorkspaceProps {
  expanded: boolean;
  schoolName: string;
  schoolReady: boolean;
  schoolUnavailable: boolean;
  sessionLabel: string;
  termLabel: string;
  roleLabel: string | null;
}

const SidebarWorkspace = ({
  expanded,
  schoolName,
  schoolReady,
  schoolUnavailable,
  sessionLabel,
  termLabel,
  roleLabel,
}: SidebarWorkspaceProps) => {
  const tooltip = expanded
    ? undefined
    : [schoolName, roleLabel, sessionLabel, termLabel]
        .filter(Boolean)
        .join(" · ");

  const avatar = (
    <span
      aria-hidden="true"
      className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary-container text-sm font-semibold text-on-primary-container"
    >
      {schoolReady ? (
        schoolName.trim().charAt(0).toUpperCase()
      ) : (
        <School size={16} />
      )}
    </span>
  );

  if (!expanded) {
    return (
      <div className="mb-4 flex justify-center" title={tooltip}>
        {avatar}
      </div>
    );
  }

  return (
    <div className="mb-5 flex items-center gap-3 border-b border-border-subtle px-2 pb-4">
      {avatar}
      <div className="min-w-0">
        <p
          className={cx(
            "truncate text-sm font-medium",
            schoolUnavailable ? "text-muted" : "text-foreground",
          )}
          aria-live={schoolUnavailable ? "polite" : undefined}
        >
          {schoolName}
        </p>
        <p className="truncate text-xs text-subtle">
          {sessionLabel}
          {termLabel && ` · ${termLabel}`}
        </p>
        {roleLabel && (
          <p className="truncate text-xs text-subtle">{roleLabel} workspace</p>
        )}
      </div>
    </div>
  );
};

export default SidebarWorkspace;
