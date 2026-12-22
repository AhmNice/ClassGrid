---
name: classgrid-frontend
description: Build and update ClassGrid web UI consistently with its Tailwind CSS 4 design tokens, React patterns, layouts, state conventions, and accessibility requirements.
---

# ClassGrid Frontend Design

Use this skill when building or changing the ClassGrid web interface in `../../../apps/web`. Treat the existing code as the source of truth: extend the current design system instead of introducing a new component library, styling system, or visual language.

## Stack and source of truth

- The frontend is React 19 + TypeScript + Vite, with React Router 7, Zustand 5, Axios, Tailwind CSS 4, `lucide-react`, and `react-hot-toast`.
- Global design tokens, Tailwind theme mappings, base styles, and light/dark palettes live in `../../../apps/web/src/index.css`.
- Reusable UI is in `../../../apps/web/src/components`; route screens are in `apps/web/src/Pages`, grouped by feature; shared shells are in `apps/web/src/layout`.
- Use `../../../apps/web/src/interface` for shared API/domain types, `apps/web/src/store` for shared state, `apps/web/src/hooks` for reusable behavior, and `apps/web/src/utils` for cross-cutting helpers. Shared auth form/layout primitives live in `apps/web/src/components/auth`; auth form/result helpers live in `apps/web/src/utils/authUi.ts`.
- There is no separate component-library or CSS-module convention. Components use semantic JSX and Tailwind utility classes, with CSS custom properties for theme-dependent values.

## Visual system

### Color and theme

Use the semantic CSS variables and their Tailwind utilities rather than hard-coded colors. The variable values are defined in `index.css`; `@theme inline` maps them to utilities such as `bg-primary`, `text-on-surface`, `border-outline-variant`, and `ring-ring`.

| Purpose | Light theme reference | Semantic token |
|---|---|---|
| Brand / primary action | Navy `#173b6c`; accent `#2457a7` | `--color-primary`, `--color-primary-accent` |
| App canvas | Cool off-white `#f8fafc` | `--color-background` |
| Main surface | White `#ffffff` | `--color-surface` |
| Layered surfaces | Slate scale `#f8fafc` → `#cbd5e1` | `--color-surface-container-low` through `--color-surface-container-highest` |
| Main text | Deep slate `#0f172a` | `--color-on-surface` / `--text-primary` |
| Secondary text | Slate `#475569`; muted `#64748b` | `--text-secondary`, `--text-muted` |
| Borders and focus | Slate `#cbd5e1`; focus blue `#2457a7` | `--border-color`, `--focus-ring` |
| Success / warning / error / info | Semantic green / amber / red / blue | `--color-{status}`, `--color-{status}-container`, `--color-on-{status}-container` |

The `.dark` class on `<html>` switches the semantic tokens; `useThemeStore` owns the light/dark/system preference and applies that class. Use semantic foreground/background pairs so the same component works in both themes. Do not select a fixed light color for a themed surface or text.

### Typography, spacing, and shape

- Geist Variable is the active heading and body font. JetBrains Mono Variable is the mono font for codes, compact metadata, and numeric labels. Although Inter and Manrope packages are installed, they are not the active global fonts.
- Prefer the spacing tokens `space-xs` (4px), `space-sm` (8px), `space-md` (12px), `space-lg` (16px), and `space-xl` (24px), or semantic aliases such as `gutter`, `gutter-dense`, and `margin`. These are available through Tailwind utilities like `p-space-md` and `gap-space-lg`.
- Existing shapes are compact and restrained: small radii on dense tables/controls, `rounded-lg` navigation items, and larger rounding on dialogs/menus. Match the closest neighboring component; do not make every surface a pill or oversized card.
- Use the primary accent sparingly for selected/active states and calls to action. Use the paired on-color token for legible text.

## Layout and component patterns

- Authenticated screens generally compose `MainLayout`: a collapsible sidebar, sticky header, breadcrumbs, and a centered `max-w-7xl` content area. Keep page content inside this shell rather than recreating global navigation.
- The shell uses viewport-height flex layout with scrolling in inner content regions. The global stylesheet sets the body to `overflow: hidden`; give long content a deliberate, keyboard-accessible scroll container instead of relying on page scrolling.
- The sidebar adapts on mobile with an overlay and closes after navigation. Use responsive Tailwind breakpoints consistent with nearby layout code.
- Build page sections from semantic HTML and focused feature components. Reuse an existing component where it fits; otherwise keep a new abstraction scoped to the feature until there is a real second use.
- Use `lucide-react` for interface icons. Mark decorative icons `aria-hidden="true"` and provide an accessible name on icon-only controls.
- Tables should use real `<table>`, `<caption>`, `<thead>`, `<th scope>`, and `<tbody>` elements. Wrap wide tables in an `overflow-x-auto` container and provide a useful empty state.
- Dialogs and popovers should follow established layering and surface tokens. `ConfirmModal` demonstrates a portal-based alert dialog, labelled title/description, Escape handling, focus management, and background-scroll locking.
- Loading, empty, error, and success states are part of the component design. Reuse the existing skeletons/loaders and toast conventions instead of leaving blank content or inventing a success-shaped fallback.

## State and data conventions

- Use component `useState` for transient UI state (open panels, filters, selected values) and a focused hook for reusable multi-step or feature behavior.
- Shared/server-backed domain state lives in Zustand feature stores. Select individual fields/actions with selectors (`useRoomStore((s) => s.rooms)`) rather than subscribing a component to the whole store.
- Stores generally own typed data, loading/error state, and async CRUD actions. Use the shared Axios client and `handleRequest` pattern where appropriate, return a typed result, and surface meaningful API errors to the UI.
- Define and reuse domain/API types from `src/interface`; keep component props explicit and typed. Normalize API representations (for example date strings to `Date`) at the data boundary rather than scattering conversion logic through rendering code.
- Derive display values and filtered/sorted options from source state with `useMemo` when useful; avoid duplicate state that can drift out of sync.
- Use `react-hot-toast` for concise operation feedback. Global error toasts are announced assertively in `App.tsx`; provide inline field errors and pending/disabled states where the interaction needs them.

## Accessibility requirements

- Prefer native semantic elements and controls. Associate every form control with a visible `<label>` or an explicit accessible name; group related controls with `<fieldset>` and `<legend>` when appropriate.
- Preserve visible keyboard focus. Follow the established `focus-visible:ring-2 focus-visible:ring-ring` pattern and choose an offset color that contrasts with the component surface.
- Buttons that do not submit a form should declare `type="button"`. Icon-only controls need a specific `aria-label`; hide purely decorative icons from assistive technology.
- Use `aria-expanded` and `aria-controls` for disclosure controls, and keep hidden content out of keyboard navigation. For custom menus/listboxes, implement and test the expected keyboard interaction and state announcements; prefer native controls when they meet the need.
- For dialogs, provide `role="dialog"` or `role="alertdialog"` as appropriate, `aria-modal`, labelled title and description, a deliberate initial focus target, Escape behavior where suitable, focus containment, and focus restoration on close.
- Do not make a table row or non-interactive element clickable without also providing an accessible, keyboard-operable control. Never nest interactive controls (for example, a button inside another button).
- Do not convey selected, conflict, success, or error state by color alone. Include text, icon plus text, or accessible state attributes as appropriate.
- Respect `prefers-reduced-motion` with `motion-reduce` variants for nonessential transitions and animations.
- Scrollbars are intentionally hidden globally in `index.css` while overflow remains scrollable. Preserve this visual preference; do not disable scrolling or rely on scrollbar visibility to communicate that content overflows. Keep scroll regions keyboard-accessible and provide other cues where needed.

## Do and don't

**Do**

- Read the nearest page/component and `index.css` before introducing a new visual treatment.
- Use semantic theme tokens, spacing utilities, and paired on-colors; verify the result in both light and dark themes.
- Keep interactions responsive, keyboard-operable, and explicit about loading, empty, and error states.
- Keep page-specific logic near its feature and extract shared behavior only when reuse is demonstrated.
- Use stable keys, typed props, and small components with clear responsibilities.

**Don't**

- Add a parallel palette, arbitrary hard-coded color values, global CSS reset, CSS framework, or third-party component kit for a local UI change.
- Assume the installed Inter/Manrope fonts are active, or replace the global font without updating the design system.
- Introduce one-off styling that conflicts with nearby conventions just to make a component visually novel.
- Use clickable `<div>`/`<tr>` elements as substitutes for buttons, nest controls, omit focus states, or rely on color alone for meaning.
- Disable scrolling or leave overflow content undiscoverable; hidden scrollbars must not prevent keyboard or touch scrolling.

## Validation

For frontend changes, run the smallest relevant checks and at minimum use the web build when the change affects TypeScript or JSX:

```bash
npm run build:web
```

For styling or interaction changes, also inspect the affected screen at narrow and wide viewport sizes, in light and dark themes, and with keyboard-only navigation.
