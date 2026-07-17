# ToneBox Catalog Visual Refresh Design

> Historical design record. The Tone Lab references below were superseded on 2026-07-17 when the simulated listening feature was removed. The generated blueprint direction is now considered a temporary fallback, not an accepted product-media target; see `2026-07-17-tonebox-stabilization-milestone-design.md`.

## Goal

Refresh the catalog and detail UI with square interface borders, a compact ToneBox
brand lockup, and more legible effect-family lettering on generated pedal
blueprints.

## Brand Header

- Replace the catalog kicker and large marketing heading with one compact header.
- The header contains:
  - a custom monochrome line icon combining an open box and a music note;
  - `ToneBox` set in the reused Maple Mono italic variable font;
  - a localized section label: `器材库` in Chinese and `Catalog` in English;
  - the existing loaded-pedal count aligned opposite the brand lockup.
- The brand lockup is the page `h1`. The icon is decorative and must use
  `aria-hidden="true"`.
- Remove the old catalog marketing heading from both locales rather than showing
  it elsewhere.
- Keep the header on the existing white page background with a simple bottom
  divider. Do not add the dark banner from the alternate concept.

## Corner Treatment

Use square corners for interface surfaces and controls:

- catalog and detail cards;
- search input;
- generated blueprint and image media frames;
- ordinary buttons;
- loading, empty, and error panels;
- detail statistics and Tone Lab panels;
- Tone Lab parameter cells.

Keep fully rounded shapes only where the shape communicates category or state:

- catalog filter chips;
- pedal type badges;
- stock availability badges;
- the Tone Lab progress track and fill.

This rule applies to UI chrome only. Rounded corners in the illustrated pedal
geometry remain unchanged because they describe the physical product.

## Blueprint Typography

- Increase the generated effect-family label (`Drive`, `Delay`, `Reverb`, and
  similar values) from its current authored size of `11.5` to approximately
  `14.5`.
- Increase the model-name label from `5` to approximately `6`.
- Preserve the current italic, weight, projection matrix, alignment, and color
  treatment.
- Verify that the longest current family and model labels stay inside the pedal
  face in both thumbnail and detail variants.

## Font Asset

- Copy `MapleMono-Italic[wght].ttf` from the sibling Element Blocker extension
  project into `public/fonts/`.
- Register it with `@font-face`, variable weight metadata, and
  `font-display: swap`.
- Apply it only to the `ToneBox` wordmark. Keep Geist for the rest of the
  interface.

## Web Interface Guideline Fixes

Within the files touched by this refresh:

- add `name="catalog-search"` and `autoComplete="off"` to the search input;
- use the typographic ellipsis character in search placeholders;
- mark decorative Lucide icons as hidden from assistive technology where they
  do not contribute an accessible name;
- replace broad `transition-all` usage on the shared button with explicit
  transition properties;
- keep visible `focus-visible` styles when square corners are introduced;
- balance the compact page heading text where appropriate.

URL-backed filter state and broader navigation changes are outside this visual
refresh.

## Responsive Behavior

- On narrow screens, keep the brand icon, wordmark, and localized section label
  together without clipping.
- Allow the loaded count to wrap below the lockup when horizontal space is
  insufficient.
- Preserve the current catalog grid breakpoints and detail layout.

## Verification

- Update component tests to assert the new localized header and absence of the
  removed marketing heading.
- Add a focused assertion for the decorative brand icon and search input
  attributes.
- Run the full test suite, lint, typecheck, and production build.
- Inspect the catalog at desktop and mobile widths in the in-app browser,
  including English locale and at least one pedal detail page.
