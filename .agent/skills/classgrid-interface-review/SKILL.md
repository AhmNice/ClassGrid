---
name: classgrid-interface-review
description: Review ClassGrid frontend screens for visual hierarchy, consistency, responsive behavior, and accessible interaction, then make focused improvements when requested.
---

# ClassGrid Interface Review

Use this skill when asked to critique, audit, or polish an existing ClassGrid screen. Treat the current product and design tokens as the baseline; report actionable issues and make focused fixes when the request calls for implementation. Use `classgrid-frontend` for detailed frontend conventions.

## Review process

1. Locate the route and its shared shell, feature components, and relevant theme tokens. Read the screen in context rather than judging an isolated component.
2. Follow the main user task from entry to completion. Check whether the information hierarchy, labels, control placement, and feedback make the next step clear.
3. Check layout behavior at narrow and wide viewports, including overflow, long content, and fixed or sticky regions. Confirm that both light and dark themes use semantic foreground and surface pairs.
4. Check keyboard access, visible focus, accessible names, semantic structure, and whether state is communicated without color alone.
5. Check loading, empty, error, disabled, and success feedback wherever the screen performs or depends on an operation.
6. Report only specific, observable findings. When asked to fix issues, make the smallest changes that address their cause and verify the affected frontend build or tests.

## Review priorities

- Prioritize blockers to task completion, inaccessible interactions, clipped or undiscoverable content, and misleading feedback.
- Next address unclear hierarchy, inconsistent spacing or component patterns, weak contrast, and unnecessary visual noise.
- Distinguish confirmed problems from risks that require runtime or browser inspection. Do not infer a defect solely from a style preference.
- Include the affected screen or component and a concise explanation of user impact for each finding. Avoid broad, unactionable advice such as “make it cleaner.”
- Preserve intended behavior and existing user content. Do not make a visual adjustment that changes interaction semantics without an explicit requirement.

## Constraints

- Use `../../../apps/web/src/index.css`, nearby pages, and shared components as the source of truth; do not prescribe a replacement design system.
- Treat browser checks as necessary for claims about actual rendering, viewport behavior, or theme appearance. If no browser inspection is available, state that limitation and base findings on code evidence.
- Avoid unrelated refactors, invented product requirements, and cosmetic churn. For a requested implementation, validate TypeScript or JSX changes with the web build.
