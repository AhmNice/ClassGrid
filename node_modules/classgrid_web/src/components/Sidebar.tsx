import {
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  School,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import {
  getNavigationForRole,
  type NavItem,
  type NavSection,
} from "../config/navigation";
import { getClassGridLogo } from "../config/brandAssets";
import { useSidebar } from "../context/SidebarContext";
import type { CurrentAcademicSession } from "../interface/AcademicSession.interface";
import api from "../lib/axios";
import { useAcademicSessionStore } from "../store/academic-session.store";
import { useAuthStore } from "../store/auth.store";
import { useThemeStore } from "../store/theme.store";

/* --------------------------------- helpers -------------------------------- */

const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-high";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/* ---------------------------------- types --------------------------------- */

interface LinkItemProps {
  link: NavItem;
  expanded: boolean;
  onNavigate: () => void;
}

interface SectionProps {
  section: NavSection;
  index: number;
  expanded: boolean;
  onNavigate: () => void;
}

/* ------------------------------ subcomponents ----------------------------- */

const LinkItem = ({ link, expanded, onNavigate }: LinkItemProps) => {
  const Icon = link.icon;
  const hasChildren = Boolean(link.children?.length);
  const [open, setOpen] = useState(false);

  const baseClasses = cx(
    "group relative flex h-10 w-full items-center rounded-lg text-sm",
    "transition-colors duration-200 motion-reduce:transition-none",
    FOCUS_RING,
    expanded ? "gap-3 px-3" : "justify-center",
  );

  const idleClasses =
    "text-on-surface-variant hover:bg-surface-container/60 hover:text-on-surface";

  const activeClasses =
    "bg-primary font-medium text-on-primary hover:bg-primary-hover";

  const row = (isActive: boolean, isOpen = false) => (
    <>
      <Icon
        size={20}
        strokeWidth={isActive ? 2.25 : 1.75}
        aria-hidden="true"
        className="shrink-0"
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
                "shrink-0 text-on-surface-variant/70 transition-transform duration-200 motion-reduce:transition-none",
                isOpen && "rotate-180",
              )}
            />
          )}
        </>
      )}
    </>
  );

  /* ------------------- Case 1: group with children (dropdown) ---------------- */
  if (hasChildren) {
    const childListId = `sidebar-group-${slug(link.label)}`;
    const showChildren = open && expanded;

    return (
      <li>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={showChildren}
          aria-controls={childListId}
          title={expanded ? undefined : link.label}
          aria-label={expanded ? undefined : link.label}
          className={cx(baseClasses, idleClasses)}
        >
          {row(false, open)}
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
              className="ml-4 mt-0.5 space-y-0.5 border-l border-outline-variant/30 pb-1 pl-2"
              aria-hidden={!showChildren}
              {...(!showChildren && { inert: "" as unknown as boolean })}
            >
              {link.children!.map((child) => (
                <LinkItem
                  key={child.label}
                  link={child}
                  expanded={expanded}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          </div>
        </div>
      </li>
    );
  }

  /* -------------------- Case 2: item without a path (trigger) --------------- */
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

  /* ------------------------- Case 3: regular NavLink ------------------------ */
  return (
    <li>
      <NavLink
        to={link.path}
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

const Section = ({ section, index, expanded, onNavigate }: SectionProps) => {
  const labelId = `sidebar-section-${slug(section.title)}`;

  return (
    <div>
      {!expanded && index > 0 && (
        <div
          aria-hidden="true"
          className="mx-2 mb-3 h-px bg-outline-variant/30"
        />
      )}

      <h2
        id={labelId}
        className={
          expanded
            ? "mb-1.5 select-none px-3 text-xs font-medium text-on-surface-variant"
            : "sr-only"
        }
      >
        {section.title}
      </h2>

      <ul aria-labelledby={labelId} className="space-y-0.5">
        {section.links.map((link) => (
          <LinkItem
            key={link.label}
            link={link}
            expanded={expanded}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </div>
  );
};

interface SidebarSchoolState {
  schoolId: string;
  name: string;
}

interface SidebarSessionState {
  userId: string;
  sessionName: string | null;
  termName: string | null;
}

/* ------------------------------- main sidebar ----------------------------- */

const Sidebar = () => {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const user = useAuthStore((state) => state.user);
  const role = user?.role;
  const getCurrentSession = useAcademicSessionStore(
    (state) => state.getCurrentSession,
  );
  const { isSidebarOpen, toggleSidebar, isMobile, closeSidebar } = useSidebar();
  const [schoolState, setSchoolState] = useState<SidebarSchoolState>({
    schoolId: "",
    name: "",
  });
  const [sessionState, setSessionState] = useState<SidebarSessionState>({
    userId: "",
    sessionName: null,
    termName: null,
  });
  const expanded = isSidebarOpen;
  const showOverlay = isMobile && isSidebarOpen;
  const hiddenOnMobile = isMobile && !isSidebarOpen;
  const ToggleIcon = expanded ? PanelLeftClose : PanelLeftOpen;
  const roleLabel =
    role === "ADMIN"
      ? "Administrator"
      : role === "TIMETABLE_OFFICER"
        ? "Timetable Officer"
        : null;
  const navigationSections = getNavigationForRole(role);
  const schoolId = user?.schoolId ?? "";
  const schoolName =
    schoolState.schoolId === schoolId && schoolState.name
      ? schoolState.name
      : schoolId
        ? "Loading school…"
        : "School unavailable";
  const schoolUnavailable =
    !schoolId ||
    (schoolState.schoolId === schoolId &&
      schoolState.name === "School unavailable");
  const sessionIsCurrent = sessionState.userId === user?.id;
  const sessionLabel = !user
    ? "No active session"
    : sessionIsCurrent
      ? (sessionState.sessionName ?? "No active session")
      : "Loading session…";
  const termLabel = sessionIsCurrent ? (sessionState.termName ?? "") : "";

  // `resolvedTheme` can be "light" | "dark" | undefined (before hydration).
  // Default to "light" so SSR/no-store renders use the lighter asset.
  const theme: "light" | "dark" = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    if (!schoolId) return;
    let active = true;

    api
      .get<{ data?: { name?: string } }>(`/schools/${schoolId}`)
      .then(({ data }) => {
        if (!active) return;
        if (!data.data?.name) {
          setSchoolState({ schoolId, name: "School unavailable" });
          return;
        }
        setSchoolState({ schoolId, name: data.data.name });
      })
      .catch(() => {
        if (!active) return;
        setSchoolState({ schoolId, name: "School unavailable" });
      });

    return () => {
      active = false;
    };
  }, [schoolId]);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    getCurrentSession().then((result) => {
      if (!active) return;
      if (!result.success || !result.data) {
        setSessionState({
          userId: user.id,
          sessionName: result.message
            .toLowerCase()
            .includes("no current session")
            ? null
            : "Session unavailable",
          termName: null,
        });
        return;
      }

      const session: CurrentAcademicSession = result.data;
      setSessionState({
        userId: user.id,
        sessionName: session.sessionName,
        termName: session.termLabel
          ? `${session.termLabel.charAt(0)}${session.termLabel.slice(1).toLowerCase()} Term`
          : null,
      });
    });

    return () => {
      active = false;
    };
  }, [getCurrentSession, user?.id]);

  useEffect(() => {
    if (!showOverlay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSidebar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showOverlay, closeSidebar]);

  const handleNavigate = () => {
    if (isMobile) closeSidebar();
  };

  return (
    <>
      {showOverlay && (
        <div
          className="fixed inset-0 z-40 bg-black/50"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label={
          roleLabel ? `${roleLabel} navigation` : "Primary navigation"
        }
        className={cx(
          "fixed left-0 top-0 z-50 flex h-dvh flex-col border-r border-outline-variant/20 bg-surface-container-high px-3 py-4 lg:sticky",
          "transition-[width,transform,visibility] duration-300 ease-out motion-reduce:transition-none",
          expanded ? "w-64" : "w-16",
          hiddenOnMobile
            ? "invisible -translate-x-full"
            : "visible translate-x-0",
          showOverlay && "shadow-xl",
        )}
      >
        <header
          className={cx(
            "mb-6 flex items-center",
            expanded ? "justify-between gap-2 px-1" : "flex-col gap-3",
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src={getClassGridLogo(theme, expanded ? "horizontal" : "icon")}
              alt="ClassGrid"
              className={
                expanded
                  ? "h-9 w-auto max-w-36 object-contain"
                  : "h-9 w-9 object-contain"
              }
            />

            {expanded && <span className="sr-only">ClassGrid</span>}
          </div>

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={expanded}
            className={cx(
              "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-on-surface-variant",
              "transition-colors hover:bg-surface-container/60 hover:text-on-surface motion-reduce:transition-none",
              FOCUS_RING,
            )}
          >
            <ToggleIcon size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        {/* School + session/term */}
        <div
          className={cx(
            "mb-4 rounded-lg border border-outline-variant/40 bg-surface-container p-3",
            !expanded && "flex justify-center p-2",
          )}
          title={
            expanded
              ? undefined
              : [schoolName, roleLabel, sessionLabel, termLabel]
                  .filter(Boolean)
                  .join(" · ")
          }
        >
          {expanded ? (
            <div className="space-y-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <School
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-on-surface-variant"
                />
                <p
                  className={cx(
                    "truncate text-sm font-medium",
                    schoolUnavailable
                      ? "text-on-surface-variant"
                      : "text-on-surface",
                  )}
                  aria-live={schoolUnavailable ? "polite" : undefined}
                >
                  {schoolName}
                </p>
              </div>
              <p className="truncate pl-6 text-xs text-on-surface-variant">
                {sessionLabel}
                {termLabel && ` · ${termLabel}`}
              </p>
              {roleLabel && (
                <p className="pl-6 text-xs text-on-surface-variant">
                  {roleLabel} workspace
                </p>
              )}
            </div>
          ) : (
            <School
              size={16}
              aria-hidden="true"
              className="text-on-surface-variant"
            />
          )}
        </div>

        <nav
          aria-label="Sidebar links"
          tabIndex={0}
          className="-mx-1 min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-1 pb-2 custom-scrollbar"
        >
          {navigationSections.map((section, index) => (
            <Section
              key={section.title}
              section={section}
              index={index}
              expanded={expanded}
              onNavigate={handleNavigate}
            />
          ))}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
