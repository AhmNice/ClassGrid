import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useEffect, useMemo } from "react";
import { getNavigationForRole } from "../../config/navigation";
import { getClassGridLogo } from "../../config/brandAssets";
import { useSidebar } from "../../context/SidebarContext";
import { useSidebarWorkspace } from "./hook/useSidebarWorkspace";
import { useAuthStore } from "../../store/auth.store";
import { useThemeStore } from "../../store/theme.store";
import SidebarSection from "./SidebarSection";
import SidebarWorkspace from "./SidebarWorkspace";
import { cx, FOCUS_RING, getExactMatchPaths } from "./utils";
import { useNavigate } from "react-router-dom";

const Sidebar = () => {
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme);
  const role = useAuthStore((state) => state.user?.role);
  const { isSidebarOpen, toggleSidebar, isMobile, closeSidebar } = useSidebar();
  const workspace = useSidebarWorkspace();

  const navigate = useNavigate();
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

  const navigationSections = useMemo(() => getNavigationForRole(role), [role]);
  const exactPaths = useMemo(
    () => getExactMatchPaths(navigationSections),
    [navigationSections],
  );

  // `resolvedTheme` can be undefined before hydration; default to light.
  const theme: "light" | "dark" = resolvedTheme === "dark" ? "dark" : "light";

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
          className="fixed inset-0 z-40 bg-(--overlay-bg)"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label={
          roleLabel ? `${roleLabel} navigation` : "Primary navigation"
        }
        className={cx(
          "fixed left-0 top-0 z-50 flex h-dvh flex-col border-r border-border-subtle bg-surface px-3 py-4 lg:sticky",
          "transition-[width,transform,visibility] duration-200 ease-out motion-reduce:transition-none",
          expanded ? "w-64" : "w-[4.25rem]",
          hiddenOnMobile
            ? "invisible -translate-x-full"
            : "visible translate-x-0",
          showOverlay && "shadow-popover",
        )}
      >
        <header
          className={cx(
            "mb-5 flex items-center",
            expanded ? "justify-between gap-2 px-1" : "flex-col gap-3",
          )}
        >
          <div
            onClick={() => navigate("/overview")}
            className="flex cursor-pointer min-w-0 items-center gap-2.5"
          >
            <img
              src={getClassGridLogo(theme, expanded ? "horizontal" : "icon")}
              alt="ClassGrid"
              className={
                expanded
                  ? "h-9 w-auto max-w-36 object-contain"
                  : "h-9 w-9 object-contain"
              }
            />
          </div>

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={expanded}
            className={cx(
              "grid h-8 w-8 shrink-0 place-items-center rounded-control text-subtle",
              "transition-colors duration-150 hover:bg-surface-container hover:text-foreground motion-reduce:transition-none",
              FOCUS_RING,
            )}
          >
            <ToggleIcon size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        <SidebarWorkspace
          expanded={expanded}
          schoolName={workspace.schoolName}
          schoolReady={workspace.schoolReady}
          schoolUnavailable={workspace.schoolUnavailable}
          sessionLabel={workspace.sessionLabel}
          termLabel={workspace.termLabel}
          roleLabel={roleLabel}
        />

        <nav
          aria-label="Sidebar links"
          tabIndex={0}
          className="-mx-3 min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden px-3 pb-2 custom-scrollbar"
        >
          {navigationSections.map((section, index) => (
            <SidebarSection
              key={section.title}
              section={section}
              index={index}
              expanded={expanded}
              exactPaths={exactPaths}
              onNavigate={handleNavigate}
              onExpandSidebar={toggleSidebar}
            />
          ))}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
