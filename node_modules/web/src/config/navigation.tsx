import {
  BookOpen,
  CalendarCog,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Clock,
  Cog,
  DoorOpen,
  GraduationCap,
  GitBranch,
  LayoutDashboard,
  Settings2,
  Sparkles,
  UserRoundCog,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "../interface/user.dto";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  path?: string;
  children?: NavItem[];
}

export interface NavSection {
  title: string;
  links: NavItem[];
  roles?: UserRole[];
}

// Single source of truth for the sidebar and the breadcrumbs.
export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Scheduling",
    links: [
      { label: "Overview", icon: LayoutDashboard, path: "/overview" },
      { label: "Timetables", icon: CalendarDays, path: "/timetables" },
      {
        label: "Timetable editor",
        icon: CalendarCog,
        path: "/timetable-editor",
      },
      {
        label: "Teacher availability",
        icon: Clock,
        path: "/teacher-availability",
      },
      { label: "Generator", icon: Sparkles, path: "/generator" },
    ],
  },
  {
    title: "Curriculum",
    links: [
      { label: "Classes", icon: Users, path: "/classes" },
      { label: "Teachers", icon: GraduationCap, path: "/teachers" },
      { label: "Subjects", icon: BookOpen, path: "/subjects" },
      { label: "Assignments", icon: ClipboardList, path: "/assignments" },
    ],
  },
  {
    title: "Structure",
    links: [
      { label: "Rooms", icon: DoorOpen, path: "/rooms" },
      { label: "Periods", icon: Clock, path: "/periods" },
      { label: "Sessions & terms", icon: CalendarRange, path: "/sessions" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Profile", icon: UserRound, path: "/profile" },
      { label: "Profile settings", icon: Settings2, path: "/profile/settings" },
    ],
  },
  {
    title: "Administration",
    roles: ["ADMIN"],
    links: [
      {
        label: "Timetable officers",
        icon: UserRoundCog,
        path: "/settings/timetable-officer",
      },
      {
        label: "General configuration",
        icon: Cog,
        path: "/settings/general",
      },
      {
        label: "Academic tracks",
        icon: GitBranch,
        path: "/settings/academic-tracks",
      },
    ],
  },
];

export const getNavigationForRole = (
  role: UserRole | null | undefined,
): NavSection[] =>
  role
    ? NAV_SECTIONS.filter(
        (section) => !section.roles || section.roles.includes(role),
      )
    : [];
