import type { NavItem, NavSection } from "../../config/navigation";

export const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export const isPathActive = (pathname: string, path: string, exact: boolean) =>
  exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);

/**
 * Paths that must match exactly because another nav item lives beneath them
 * (e.g. "/profile" vs "/profile/settings"), so only one item is highlighted.
 */
export const getExactMatchPaths = (sections: NavSection[]): Set<string> => {
  const paths: string[] = [];
  const walk = (items: NavItem[]) => {
    items.forEach((item) => {
      if (item.path) paths.push(item.path);
      if (item.children) walk(item.children);
    });
  };
  sections.forEach((section) => walk(section.links));

  return new Set(
    paths.filter((p) => paths.some((other) => other !== p && other.startsWith(`${p}/`))),
  );
};
