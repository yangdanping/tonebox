# ToneBox Catalog Sidebar Layout Design

Date: 2026-07-25

## Goal

Reorganize the catalog content below the hero into a responsive browsing layout:

- desktop: search and filters on the left, catalog results on the right;
- mobile and tablet: search and filter controls above the catalog results;
- the results grid never exceeds three cards per row;
- the page container becomes wide enough that three desktop cards retain the current comfortable reading density.

The change is structural. Existing search, URL-backed filter state, data fetching, card content, hero treatment, colors, and product-media behavior remain unchanged.

## Selected Approach

Use an explicit page grid with a fixed-width control column and a flexible result column.

- The catalog content and hero header use a shared maximum width of `96rem`.
- At the large desktop breakpoint, the content becomes a two-column grid:
  - control column: approximately `16rem`;
  - column gap: `2rem`;
  - results column: `minmax(0, 1fr)`.
- Below that breakpoint, both areas return to a single vertical flow.
- The control column is sticky on desktop so search and filters remain available while the user browses a long result list.
- The results grid uses one column on narrow phones, two columns from the existing small breakpoint, and three columns only at the extra-wide breakpoint.

This is preferred over a percentage-based sidebar because the filter labels do not need to grow on wide screens. It is preferred over an auto-fitting card grid because the product requirement is an explicit maximum of three cards, not a fluid grid that may produce a fourth column.

## Control Column

The left column groups all catalog controls:

1. the existing labeled search field;
2. a filter heading and mobile disclosure button;
3. the pedal-type filter group;
4. the tone filter group.

Type and tone filters gain visible group labels instead of relying only on screen-reader legends. Existing pill buttons, active styles, 44px minimum targets, query behavior, and URL synchronization remain intact.

On desktop:

- all filter groups are always visible;
- the mobile disclosure button is hidden;
- the column remains sticky with a modest top offset;
- related controls use 8–12px spacing, while the type and tone groups use 20–24px separation.

No card-like wrapper, decorative shadow, or heavy panel background is added. Alignment and spacing provide the grouping.

## Mobile Interaction

On mobile and tablet:

- the search field is always visible at the top;
- a single “筛选 / Filters” button expands or collapses the filter groups;
- filters are collapsed by default to keep catalog cards near the first viewport;
- if URL-backed filters are active, the button shows the number of active filter dimensions so the hidden state is not misleading;
- the button uses `aria-expanded` and `aria-controls`;
- expanding filters does not change or clear the current selection.

The catalog list follows immediately below the control area. Existing filter buttons continue to wrap within their groups.

## Results Column

Loading, error, empty, and populated states all render inside the same right-side results region. This prevents structural jumps when a request changes state.

The populated and loading grids use the same column rules:

- default: one column;
- small and medium screens: two columns when width allows;
- extra-wide desktop: three columns;
- never four columns.

The existing `PedalCard` component does not change. Its image ratio, information hierarchy, pricing, stock state, and detail action stay consistent.

## Responsive Boundaries

- Narrow mobile: vertical controls, collapsed filters, one card per row.
- Wide mobile and tablet: vertical controls, collapsed filters, up to two cards per row.
- Desktop: sticky left controls and right results, generally two cards per row.
- Extra-wide desktop: sticky left controls and three cards per row.

The three-column breakpoint is intentionally later than the two-column page transition. This prevents cards from being squeezed when the sidebar first appears.

## Accessibility

- Search retains its visible label, accessible name, and focus treatment.
- The mobile filter trigger is a native button with an accessible expanded state and controlled-region reference.
- Type and tone remain separate `fieldset` groups with visible `legend` labels.
- Filter pills retain `aria-pressed`.
- Collapsed filter content is removed from keyboard navigation.
- Desktop CSS always reveals the groups without requiring JavaScript interaction.
- Existing reduced-motion and focus-visible behavior remains unchanged.

## Testing and Verification

Component tests will verify:

- search and filter groups belong to the control region;
- product cards and request states belong to the results region;
- the mobile disclosure exposes `aria-expanded` and toggles filter visibility;
- an active URL-backed filter is reflected in the disclosure count;
- filter selection still updates the URL and request inputs;
- desktop layout and result grids contain the intended explicit one/two/three-column classes.

Verification will include:

- focused catalog component tests;
- the full test suite;
- lint, TypeScript checking, and production build;
- browser inspection at narrow mobile, tablet, desktop, and extra-wide desktop widths;
- confirmation that the result grid never renders four columns;
- confirmation that the desktop sidebar remains usable while scrolling;
- confirmation that no horizontal overflow appears around 320px.

## Out of Scope

- Changes to catalog API behavior or backend data.
- New filter dimensions, sorting, pagination, or result-count copy.
- Changes to card content or product media.
- Changes to the hero image treatment beyond matching the wider horizontal container.
- A modal, drawer, or separate mobile filter route.
