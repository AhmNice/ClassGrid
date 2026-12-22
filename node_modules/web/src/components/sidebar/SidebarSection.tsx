import type { NavSection } from "../../config/navigation";
import SidebarNavItem from "./SidebarNavItem";
import { slug } from "./utils";

interface SidebarSectionProps {
  section: NavSection;
  index: number;
  expanded: boolean;
  exactPaths: ReadonlySet<string>;
  onNavigate: () => void;
  onExpandSidebar: () => void;
}

const SidebarSection = ({
  section,
  index,
  expanded,
  exactPaths,
  onNavigate,
  onExpandSidebar,
}: SidebarSectionProps) => {
  const labelId = `sidebar-section-${slug(section.title)}`;

  return (
    <div>
      {!expanded && index > 0 && (
        <div aria-hidden="true" className="mx-2 mb-3 h-px bg-border" />
      )}

      <h2
        id={labelId}
        className={
          expanded
            ? "mb-1.5 select-none px-3 text-[11px] font-semibold tracking-[0.08em] text-subtle uppercase"
            : "sr-only"
        }
      >
        {section.title}
      </h2>

      <ul aria-labelledby={labelId} className="space-y-0.5">
        {section.links.map((link) => (
          <SidebarNavItem
            key={link.label}
            link={link}
            expanded={expanded}
            exactPaths={exactPaths}
            onNavigate={onNavigate}
            onExpandSidebar={onExpandSidebar}
          />
        ))}
      </ul>
    </div>
  );
};

export default SidebarSection;
