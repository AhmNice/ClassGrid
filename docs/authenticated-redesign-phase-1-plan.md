# ClassGrid Authenticated Redesign — Phase 1 Plan

## Goal

Establish a premium, reusable visual foundation for the authenticated ClassGrid application and use the dashboard to demonstrate it. This is a visual redesign; preserve routes, API contracts, business logic, authentication, authorization, and theme behavior. Do not redesign every feature page in this phase.

## Project guidance

- Read `../.agent/skills` and `../.agent/skills` before implementation.
- Treat `apps/web/src/index.css` as the source of truth for semantic tokens, typography, Tailwind mappings, and theme palettes.
- Extend existing layouts and components. Do not introduce a parallel component library or styling system.
- Use semantic CSS variables and Tailwind utilities; preserve light/dark compatibility and reduced-motion behavior.
- Keep UI semantic and keyboard accessible, with visible focus and responsive layouts.
- Do not modify backend code or alter business logic.

## Architecture findings

- `apps/web/src/layout/MainLayout.tsx` is the authenticated shared shell. It composes `SidebarProvider`, `Sidebar`, `Header`, `Breadcrumbs`, and a centered `max-w-7xl` content wrapper.
- Main content scrolls in an inner, keyboard-focusable region. The document body is intentionally non-scrolling; preserve this scroll model.
- `apps/web/src/components/sidebar/Sidebar.tsx` owns the responsive sidebar experience, with navigation sourced from `apps/web/src/config/navigation.tsx`. Navigation is role-filtered, supports nested items, collapsed desktop state, and a mobile overlay that closes after navigation.
- `apps/web/src/components/Header.tsx` contains search, theme toggle, notifications, mobile navigation trigger, and account menu. Preserve existing behavior.
- `apps/web/src/index.css` defines Geist and Geist Mono, semantic light/dark tokens, spacing aliases, focus treatment, reduced-motion handling, and timetable subject colors.
- `apps/web/src/store/theme.store.ts` owns light/dark/system preference and applies the `.dark` class on `<html>`. Preserve this behavior.
- `apps/web/src/App.tsx` defines routes, protected and admin layouts, lazy loading, and global toast configuration. Preserve routes and auth gates.
- `apps/web/src/Pages/dashboard/Dashboard.tsx` currently only renders “overview” inside `MainLayout`; there is no existing dashboard composition to retain.

## Design direction

Create a calm, precise school-operations interface with cool neutral surfaces, clear typographic hierarchy, restrained brand color, subtle borders, and compact navigation suited to dense administrative workflows. Avoid generic dashboard card grids, unsupported metrics, excess decoration, and unnecessary gradients or shadows. Keep enough visual continuity with the ClassGrid landing page to feel like one product.

## Incremental implementation order

1. **Design tokens and typography:** refine existing semantic tokens in `apps/web/src/index.css` for primary/accent, backgrounds and surfaces, text hierarchy, borders, focus, statuses, spacing, radii, shadows, and transitions. Keep both themes and current theme switching functional.
2. **Sidebar and header:** improve visual hierarchy, alignment, selected/hover/focus states, and spacing while retaining navigation, role filtering, collapse behavior, mobile overlay, search, theme, notifications, and account actions.
3. **Shared page layout:** refine content widths, responsive padding, page title/description/actions patterns, and section spacing through the shared layout and existing reusable components.
4. **Reusable UI:** improve existing controls and data components only where needed for a coherent foundation; avoid duplicate primitives.
5. **Dashboard:** inspect available stores/API-backed data first, then present supported academic-session context, timetable status, relevant school statistics, activity, or administrative actions where data exists. Do not invent data or functionality.

After each major step, review the relevant implementation for preserved behavior before proceeding. For final validation, run the frontend build and lint if available, then inspect the rendered interface at wide and narrow sizes, in both themes, and with keyboard navigation. Do not claim visual verification unless the rendered app was inspected.

## Implementation status

- **Tokens:** Tuned the light and dark neutral surfaces, text/border contrast, primary/accent colors, and added semantic type-size aliases in `apps/web/src/index.css`. Geist remains the active typeface.
- **Shell:** Refined sidebar width/surface/section labels/active states, header/account control, responsive breadcrumb gutters, and shared scroll content spacing. Existing responsive and role-filtered navigation behavior remains in place.
- **Reusable page heading:** Updated `TitleCard` to use the shared quiet heading/action treatment while keeping its props and current call sites.
- **Dashboard:** Replaced the placeholder with an operational overview using the existing current academic session fields and links to existing routes. It shows session context, week progress, instructional weeks, terms, and conflicts only when present.
- **Checks:** Vite production bundling passes. Lint passes for the changed TSX files. The full web build is blocked by pre-existing TypeScript errors in `src/lib/request.ts` (`UserDTO` export) and `src/Pages/timetable/Timetables.tsx` (`duplicateTimetable` store method). Repository-wide lint reports existing errors in generator/session/timetable hooks and stores.
- **Visual inspection:** The IDE Browser redirected `/overview` to the sign-in screen because there is no authenticated browser session. Desktop/mobile and light/dark rendered review remains pending; do not claim it was visually verified.
