---
name: classgrid-visual-design
description: Design and build distinctive, premium ClassGrid experiences, including polished authenticated application interfaces and high-end public marketing websites.
---

# ClassGrid Visual Design

Use this skill whenever creating a new screen, redesigning an existing screen, building the public marketing website, or improving the visual hierarchy of a ClassGrid interface.

This skill covers two design contexts:

1. **Product UI:** Authenticated application screens, dashboards, forms, tables, dialogs and administrative workflows.
2. **Marketing UI:** Public landing pages, product storytelling, pricing pages, marketing sections and conversion-focused experiences.

Understand which context the task belongs to before making design decisions.

Pair this skill with `classgrid-frontend` for implementation details. This skill focuses on art direction, visual hierarchy, composition, design quality and user experience.

# 1. Design workflow

Before implementation:

1. Identify whether the task concerns the authenticated product or the public marketing website.
2. Understand the user's objective, target audience and primary action.
3. Inspect the existing project structure, relevant routes, nearby components and available assets.
4. Study the existing product where necessary to understand actual capabilities and workflows.
5. Establish a deliberate visual direction before writing components.
6. Implement the design using reusable components and appropriate styling conventions.
7. Review the complete experience at desktop, tablet and mobile sizes.
8. Verify interactions, accessibility, loading states and other relevant states.

Do not immediately default to familiar dashboard layouts, generic SaaS templates or repetitive card grids.

Every design should have a clear creative direction and a reason behind its composition.

# 2. Product UI design

For authenticated ClassGrid interfaces, prioritize clarity, precision, consistency and task completion.

## Visual direction

- Aim for a precise, calm and confident school-operations product.
- Keep dense timetable and administration workflows easy to scan.
- Establish hierarchy through typography, alignment, spacing and restrained surface changes.
- Use domain-specific interface content rather than generic dashboard filler.
- Avoid unnecessary decorative charts, unexplained metrics and meaningless visual elements.
- Use motion only when it clarifies a state change or interaction.
- Preserve the established product visual language when modernizing existing screens.

## Product design system

The authenticated application has an established design system.

- Read `../../../apps/web/src/index.css` before introducing a visual treatment.
- Use existing semantic theme tokens and Tailwind utilities.
- Preserve light and dark theme compatibility.
- Reuse existing layouts, components and interaction patterns.
- Do not introduce a parallel component library or styling system.
- Do not arbitrarily replace the application's global typography, palette or design tokens.

The existing application design system remains the source of truth for authenticated screens.

# 3. Public marketing website design

When designing the ClassGrid marketing website, use a different creative standard.

The marketing website should position ClassGrid as a sophisticated, internationally competitive SaaS product.

Do not make it look like a typical school website or a generic school management system template.

The objective is to establish a distinctive brand identity, communicate product value and encourage visitors to take action.

## Creative freedom

The marketing website has its own visual context.

You are allowed to explore:

- A new marketing colour palette.
- Distinctive display typography.
- Alternative typography pairings.
- Editorial and asymmetric layouts.
- Large-scale visual compositions.
- Sophisticated backgrounds and textures.
- Carefully designed product illustrations and mockups.
- Subtle gradients, lighting and depth where appropriate.
- Distinctive motion and interaction patterns.

Do not blindly inherit the authenticated application's colour palette, typography or component styling.

However, maintain enough brand continuity that visitors recognize the marketing website as ClassGrid.

The marketing design system must remain separate from the authenticated application's design system.

Do not modify global application tokens or redesign the authenticated dashboard simply to support the marketing website.

## Creative direction

Explore premium digital product aesthetics rather than conventional education website aesthetics.

Useful design references include:

- **Linear:** Visual precision, typography, restrained layouts and product storytelling.
- **Stripe:** Sophisticated compositions, visual depth and strong marketing hierarchy.
- **Vercel:** Geometric precision, technical confidence and structured layouts.
- **Mercury:** Editorial typography, whitespace and polished brand presentation.
- **Attio:** Distinctive art direction and carefully composed product visuals.

These are references for design principles, not templates to copy.

Do not reproduce their layouts, branding or visual assets directly.

Develop an original visual identity for ClassGrid.

## Marketing visual principles

### Typography

- Use expressive, intentional display typography.
- Establish a strong contrast between headlines and supporting copy.
- Avoid generic heading scales that make every section look identical.
- Use concise, confident marketing language.
- Ensure readability across screen sizes.

### Colour

- Explore a distinctive, restrained palette.
- Use contrast intentionally to establish hierarchy.
- Consider light and dark section transitions.
- Avoid relying on excessive gradients or saturated colours to create visual interest.
- Maintain sufficient text and interface contrast.

### Composition

- Use asymmetric grids where appropriate.
- Create visual rhythm through varied section layouts.
- Use generous whitespace.
- Combine typography with product visuals.
- Avoid repetitive collections of identical feature cards.
- Make each section feel intentionally composed.

### Surfaces and details

- Use borders, shadows, textures and depth selectively.
- Avoid excessive glassmorphism.
- Avoid making every element a rounded card.
- Keep decorative details subtle and purposeful.
- Pay attention to small alignment and spacing inconsistencies.

# 4. ClassGrid product storytelling

The marketing website must communicate the actual value of ClassGrid.

ClassGrid is an academic organization and intelligent timetable management platform for schools.

Its audience includes:

- School owners.
- Principals.
- Academic administrators.
- Timetable officers.

Its product capabilities include academic organization, teacher and subject management, academic tracks, scheduling constraints and intelligent timetable generation.

The timetable generator should receive particular visual attention because it is a major product differentiator.

## Product visuals

Prefer realistic product-interface compositions over generic education illustrations.

Show actual or carefully reconstructed ClassGrid interfaces where appropriate.

Useful product visuals include:

- Weekly timetable grids.
- Teacher and subject assignments.
- Academic session configuration.
- Class and academic track organization.
- Scheduling constraints.
- Timetable generation and results.

Product mockups must represent actual functionality.

Do not invent interface features, metrics, capabilities or workflows that are not supported by the application.

## Marketing storytelling

Structure the experience around the visitor's understanding:

1. What ClassGrid does.
2. The administrative problem it addresses.
3. How the product works.
4. What makes its capabilities useful.
5. Why a school should consider adopting it.
6. What action the visitor should take next.

Use meaningful headlines and concise supporting copy.

Do not fill sections with generic marketing language.

# 5. Landing page composition

When creating or redesigning the ClassGrid landing page, consider the following structure:

1. **Navigation:** Distinctive branding, clear navigation and primary CTA.
2. **Hero:** Strong brand statement, concise value proposition and prominent product composition.
3. **Problem:** Communicate the difficulty of organizing school timetables and academic operations.
4. **Product intelligence:** Showcase how ClassGrid handles scheduling requirements.
5. **Feature storytelling:** Demonstrate important capabilities using varied compositions.
6. **Workflow:** Explain the journey from school configuration to timetable generation.
7. **Product showcase:** Present detailed, realistic product interfaces.
8. **Trust:** Use only genuine, verifiable information.
9. **Final CTA:** Give visitors a clear next action.
10. **Footer:** Organized navigation and relevant information.

This is a guide, not a rigid template.

Choose the number, order and composition of sections based on the product story.

Do not force unnecessary sections into the page.

## Hero quality

The hero must establish the visual identity immediately.

Prioritize:

- A memorable headline.
- Clear product positioning.
- A strong visual focal point.
- A realistic product demonstration.
- Clear primary and secondary actions.
- Excellent composition at desktop and mobile widths.

The hero should communicate the product's value even without animation.

# 6. Motion and interaction

Motion should enhance the experience rather than become the experience.

Use appropriate techniques such as:

- Scroll-triggered reveals.
- Subtle parallax.
- Smooth section transitions.
- Product interface micro-interactions.
- Carefully animated timetable demonstrations.
- Refined hover and focus states.
- Responsive navigation transitions.

For authenticated product screens, keep animations short and functional.

For marketing pages, more expressive motion is acceptable when it reinforces the visual concept.

Always:

- Respect `prefers-reduced-motion`.
- Avoid unnecessary animation libraries.
- Avoid distracting continuous movement.
- Maintain performance on lower-powered devices.
- Ensure interactions remain accessible.

# 7. Responsive design

Treat mobile as a deliberate design context, not merely a compressed desktop layout.

For product UI:

- Preserve essential actions and information.
- Make dense tables and timetable views usable.
- Provide intentional overflow behaviour.
- Keep forms and controls accessible.

For marketing UI:

- Recompose layouts where necessary.
- Adjust headline scale and product visuals.
- Maintain visual hierarchy.
- Avoid oversized desktop compositions overflowing mobile screens.
- Preserve the quality of the creative direction at smaller widths.

Review narrow, medium and wide viewports.

# 8. Accessibility and interaction quality

All interfaces must be accessible and usable.

- Use semantic HTML.
- Use keyboard-operable controls.
- Provide visible focus states.
- Give icon-only actions accessible names.
- Never rely on colour alone to communicate meaning.
- Associate form fields with labels.
- Use appropriate ARIA attributes.
- Respect reduced-motion preferences.
- Ensure adequate contrast.
- Avoid nested interactive controls.

For product UI, account for initial, loading, empty, error, disabled and success states where applicable.

For marketing UI, ensure navigation, CTAs, forms and interactive demonstrations work correctly.

# 9. Implementation constraints

## Authenticated product

- Read `../../../apps/web/src/index.css` and the nearest existing screen before introducing a visual treatment.
- Use existing semantic theme tokens.
- Reuse the authenticated shell and existing components.
- Do not recreate global navigation.
- Do not introduce a parallel component kit or styling system.
- Preserve existing application behaviour.

## Public marketing website

- Inspect the existing routing and application structure.
- Determine the appropriate route and layout separation.
- Keep marketing-specific styling scoped to the marketing experience.
- Create a separate marketing design system where necessary.
- Do not modify global authenticated application tokens merely to achieve the marketing aesthetic.
- Reuse existing assets where appropriate.
- Use optimized images and avoid unnecessary dependencies.
- Connect CTAs to real application routes.
- Do not create fake backend functionality.
- Do not fabricate testimonials, customer logos, statistics, certifications or unsupported capabilities.

## General engineering quality

- Follow existing React and TypeScript conventions.
- Use reusable components with clear responsibilities.
- Avoid explicit `any`.
- Keep styling maintainable.
- Avoid unnecessary abstractions.
- Do not introduce dependencies without a clear reason.
- Preserve existing application functionality.

# 10. Quality standard

Do not settle for a technically functional but visually ordinary result.

For product UI, the result should feel coherent, precise and easy to use.

For marketing UI, the result should feel distinctive, premium, carefully art-directed and internationally competitive.

Before considering a design complete, evaluate:

- Does the design have a clear visual identity?
- Is the visual hierarchy immediately understandable?
- Does the composition feel intentional?
- Is the typography well balanced?
- Are spacing and alignment consistent?
- Does the design communicate actual product value?
- Are the visual elements useful rather than decorative?
- Does the experience work at all viewport sizes?
- Does it feel like a polished, professionally designed product?

If the design looks like a generic template, reconsider the art direction and composition.

# 11. Handoff and validation

When implementing, summarize:

- The design direction.
- The hierarchy and composition decisions.
- Important interaction changes.
- Components and styling systems introduced.
- Any behaviour that remains unverified.

Run the smallest relevant frontend checks.

For TypeScript or JSX changes, run the web build:

```bash
npm run build:web
```

For visual changes, inspect the affected experience at narrow and wide viewport sizes.

For authenticated screens, inspect both light and dark themes.

For marketing pages, inspect the complete page flow, responsive layouts, navigation and CTA behaviour.

Never claim a visual state was verified in a browser unless it was actually inspected.