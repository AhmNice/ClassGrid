import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import type { NavItem } from "../../config/navigation";
import { cx, FOCUS_RING, isPathActive, slug } from "./utils";

interface SidebarNavItemProps {
  link: NavItem;
  expanded: boolean;
  exactPaths: ReadonlySet<string>;
  onNavigate: () => void;
  /** Called when a group is clicked while the sidebar is collapsed. */
  onExpandSidebar: () => void;
  depth?: number;
}

const hasActiveDescendant = (
  link: NavItem,
  pathname: string,
  exactPaths: ReadonlySet<string>,
): boolean =>
  (link.children ?? []).some(
    (child) =>
      (child.path
        ? isPathActive(pathname, child.path, exactPaths.has(child.path))
        : false) || hasActiveDescendant(child, pathname, exactPaths),
  );

const SidebarNavItem = ({
  link,
  expanded,
  exactPaths,
  onNavigate,
  onExpandSidebar,
  depth = 0,
}: SidebarNavItemProps) => {
  const Icon = link.icon;
  const { pathname } = useLocation();
  const hasChildren = Boolean(link.children?.length);
  const groupActive =
    hasChildren && hasActiveDescendant(link, pathname, exactPaths);

  // null = follow the route (open when a child is active); boolean = user choice
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const isOpen = manualOpen ?? groupActive;
  const showChildren = isOpen && expanded;

  const isChild = depth > 0;

  const baseClasses = cx(
    "group relative flex w-full items-center rounded-control text-sm",
    "transition-colors duration-150 motion-reduce:transition-none",
    FOCUS_RING,
    isChild ? "h-9" : "h-10",
    expanded ? "gap-3 px-3" : "justify-center",
  );

  const idleClasses =
    "text-muted hover:bg-surface-container hover:text-foreground";

  // Selected: tinted container, accent icon, and a rail that sits flush with
  // the sidebar edge (top level) or on the group's guide line (children).
  const activeClasses = cx(
    "bg-primary-container/75 font-medium text-on-primary-container",
    "before:absolute before:inset-y-1.5 before:rounded-full before:bg-primary-accent",
    isChild
      ? "before:-left-[9px] before:w-0.5"
      : "before:-left-3 before:w-[3px] before:rounded-l-none",
  );

  const groupActiveClasses =
    "font-medium text-foreground hover:bg-surface-container";

  const row = (isActive: boolean) => (
    <>
      <Icon
        size={isChild ? 16 : 20}
        strokeWidth={isActive ? 2 : 1.75}
        aria-hidden="true"
        className={cx(
          "shrink-0 transition-colors duration-150 motion-reduce:transition-none",
          isActive && "text-primary-accent",
        )}
      />
      {expanded && (
        <>
          <span className="flex-1 truncate whitespace-nowrap text-left">
            {link.label}
          </span>
          {hasChildren && (
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={cx(
                "shrink-0 text-subtle transition-transform duration-200 motion-reduce:transition-none",
                isOpen && "rotate-180",
              )}
            />
          )}
        </>
      )}
    </>
  );

  /* ------------------- Case 1: group with children (dropdown) -------------- */
  if (hasChildren) {
    const childListId = `sidebar-group-${slug(link.label)}`;

    const handleClick = () => {
      if (!expanded) {
        onExpandSidebar();
        setManualOpen(true);
        return;
      }
      setManualOpen(!isOpen);
    };

    return (
      <li>
        <button
          type="button"
          onClick={handleClick}
          aria-expanded={showChildren}
          aria-controls={childListId}
          title={expanded ? undefined : link.label}
          aria-label={expanded ? undefined : link.label}
          className={cx(baseClasses, groupActive ? groupActiveClasses : idleClasses)}
        >
          {row(false)}
        </button>

        <div
          id={childListId}
          className={cx(
            "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
            showChildren ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
          )}
        >
          <div className="overflow-hidden">
            <ul
              className="ml-5 mt-0.5 space-y-0.5 border-l border-border pb-1 pl-2"
              aria-hidden={!showChildren}
              inert={!showChildren}
            >
              {link.children!.map((child) => (
                <SidebarNavItem
                  key={child.label}
                  link={child}
                  expanded={expanded}
                  exactPaths={exactPaths}
                  onNavigate={onNavigate}
                  onExpandSidebar={onExpandSidebar}
                  depth={depth + 1}
                />
              ))}
            </ul>
          </div>
        </div>
      </li>
    );
  }

  /* -------------------- Case 2: item without a path (trigger) -------------- */
  if (!link.path) {
    return (
      <li>
        <button
          type="button"
          title={expanded ? undefined : link.label}
          aria-label={expanded ? undefined : link.label}
          className={cx(baseClasses, idleClasses)}
        >
          {row(false)}
        </button>
      </li>
    );
  }

  /* ------------------------- Case 3: regular NavLink ----------------------- */
  return (
    <li>
      <NavLink
        to={link.path}
        end={exactPaths.has(link.path)}
        onClick={onNavigate}
        title={expanded ? undefined : link.label}
        aria-label={expanded ? undefined : link.label}
        className={({ isActive }) =>
          cx(baseClasses, isActive ? activeClasses : idleClasses)
        }
      >
        {({ isActive }) => row(isActive)}
      </NavLink>
    </li>
  );
};

export default SidebarNavItem;
