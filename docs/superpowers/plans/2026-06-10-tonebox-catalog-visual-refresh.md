# ToneBox Catalog Visual Refresh Implementation Plan

> Historical completion record. Tone Lab was removed on 2026-07-17, and the generated blueprint is now only a temporary fallback pending a product-media redesign.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the catalog hero with a compact ToneBox brand lockup, square the interface chrome, and enlarge generated blueprint labels.

**Architecture:** Add one focused brand component for the custom SVG and wordmark, then update existing feature components in place. Keep semantic category and state pills rounded while making ordinary surfaces and controls square.

**Tech Stack:** React 19, TypeScript, Tailwind CSS 4, Vitest, Testing Library

---

### Task 1: Lock Down Header Behavior

**Files:**

- Modify: `src/App.test.tsx`
- Modify: `src/features/pedals/components.test.tsx`

- [x] Replace expectations for the old kicker and marketing heading with a single localized heading.
- [x] Assert the old marketing heading is absent.
- [x] Assert the catalog search input has `name="catalog-search"` and `autocomplete="off"`.
- [x] Run the focused tests and verify they fail for the missing implementation.

### Task 2: Implement Brand Header And Font

**Files:**

- Create: `src/features/pedals/ToneBoxBrand.tsx`
- Create: `public/fonts/MapleMono-Italic[wght].ttf`
- Modify: `src/features/pedals/CatalogPage.tsx`
- Modify: `src/i18n/translation.ts`
- Modify: `src/index.css`

- [x] Add the decorative open-box music-note SVG.
- [x] Render a single `h1` with the Maple Mono `ToneBox` wordmark and localized section label.
- [x] Remove the old marketing heading translation keys and use a typographic ellipsis in placeholders.
- [x] Register the local variable font with `font-display: swap`.
- [x] Add search input attributes and decorative icon accessibility metadata.
- [x] Run focused tests until green.

### Task 3: Square UI Chrome

**Files:**

- Modify: `src/components/ui/button.tsx`
- Modify: `src/features/pedals/CatalogPage.tsx`
- Modify: `src/features/pedals/PedalCard.tsx`
- Modify: `src/features/pedals/PedalMedia.tsx`
- Modify: `src/features/pedals/PedalBlueprint.tsx`
- Modify: `src/features/pedals/PedalDetailPage.tsx`
- Modify: `src/features/pedals/ToneLabPreview.tsx`

- [x] Remove corner radius utilities from ordinary surfaces and controls.
- [x] Preserve rounded filter, type, stock, and progress indicators.
- [x] Replace shared button `transition-all` with explicit transition properties.
- [x] Mark decorative icons hidden where button text already supplies the accessible name.

### Task 4: Increase Blueprint Typography

**Files:**

- Modify: `src/features/pedals/PedalBlueprint.tsx`
- Modify: `src/features/pedals/components.test.tsx`

- [x] Add assertions for the authored effect and model font sizes.
- [x] Run the focused test and verify it fails.
- [x] Increase effect-family size to `14.5` and model size to `6`.
- [x] Run the focused test until green.

### Task 5: Verify

**Files:**

- Verify all modified files.

- [x] Run `pnpm test`.
- [x] Run `pnpm lint`.
- [x] Run `pnpm typecheck`.
- [x] Run `pnpm build`.
- [x] Inspect Chinese and English catalog pages at desktop and mobile widths.
- [x] Inspect one detail page and confirm square UI chrome and readable blueprint labels.
