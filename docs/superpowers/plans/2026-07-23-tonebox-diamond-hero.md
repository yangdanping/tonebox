# ToneBox Diamond Hero Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add a reusable, responsive Canvas image component with a default Diamond effect and use the supplied pedalboard photo as the catalog’s top identity banner.

**Architecture:** Pure TypeScript resolves safe effect options, image placement and Diamond geometry; a React component owns image loading, resizing, Canvas drawing and original-image fallback. `CatalogPage` only supplies the local asset, translated alternative text and the selected visual parameters.

**Tech Stack:** React 19, TypeScript 6, HTML Canvas 2D, ResizeObserver, Tailwind CSS 4, Vitest, Testing Library, Vite 8

## Global Constraints

- Do not add a runtime rendering dependency.
- Default `effect` is exactly `"diamond"`.
- Every numeric prop is clamped before it reaches the drawing loop.
- Device pixel ratio defaults to a maximum of `2`.
- Canvas failure must reveal the original image with the real alternative text.
- The banner sits after the existing brand header and before search, filters and products.
- The effect has no continuous animation.
- The original source file is copied unchanged to `public/images/home/tonebox-pedalboard.jpg`.
- The reusable component defaults to a 16:9 box and `lazy` / `auto` image loading; the catalog hero opts into `eager` / `high`.

---

### Task 1: Define safe Diamond rendering primitives

**Files:**

- Create: `src/components/media/ascii-image.ts`
- Test: `src/components/media/ascii-image.test.ts`

**Interfaces:**

- Produces: `AsciiImageEffect`, `AsciiImageColorMode`, `AsciiImageFit`, `AsciiImageOptions`, `AsciiImageOptionsInput`, `resolveAsciiImageOptions(input)`, `getImagePlacement(input)`, `getDiamondSample(input)`, and `drawAsciiImage(input)`.
- Consumes: browser `CanvasRenderingContext2D`, `CanvasImageSource` and `OffscreenCanvas | HTMLCanvasElement`.

- [x] **Step 1: Write failing option and geometry tests**

```ts
expect(resolveAsciiImageOptions({})).toMatchObject({
  effect: "diamond",
  cellSize: 10,
  contrast: 1.18,
  brightness: 0,
  backdropOpacity: 0.24,
  maxDevicePixelRatio: 2,
})

expect(
  resolveAsciiImageOptions({
    cellSize: 0,
    contrast: 99,
    brightness: -99,
    backdropOpacity: 9,
    focalPoint: { x: -1, y: 8 },
    maxDevicePixelRatio: 12,
  })
).toMatchObject({
  cellSize: 4,
  contrast: 2,
  brightness: -1,
  backdropOpacity: 1,
  focalPoint: { x: 0, y: 1 },
  maxDevicePixelRatio: 3,
})

expect(
  getDiamondSample({
    red: 255,
    green: 255,
    blue: 255,
    alpha: 255,
    cellSize: 10,
    contrast: 1,
    brightness: 0,
  }).radius
).toBeGreaterThan(4)
```

- [x] **Step 2: Run the focused test and observe the missing-module failure**

Run: `pnpm test src/components/media/ascii-image.test.ts`

Expected: FAIL because `./ascii-image` does not exist.

- [x] **Step 3: Implement defaults, clamps, placement and sample calculation**

```ts
export function resolveAsciiImageOptions(
  input: AsciiImageOptionsInput = {}
): AsciiImageOptions

export function getImagePlacement(input: {
  sourceWidth: number
  sourceHeight: number
  targetWidth: number
  targetHeight: number
  fit: AsciiImageFit
  focalPoint: { x: number; y: number }
}): { sourceX: number; sourceY: number; sourceWidth: number; sourceHeight: number }

export function getDiamondSample(input: {
  red: number
  green: number
  blue: number
  alpha: number
  cellSize: number
  contrast: number
  brightness: number
}): { color: string; luminance: number; radius: number }
```

Use `clamp(value, min, max)`, Rec. 709 luminance weights `0.2126 / 0.7152 / 0.0722`, and a radius range of `cellSize * 0.08` through `cellSize * 0.68`.

- [x] **Step 4: Implement one-pass Canvas drawing**

`drawAsciiImage` must clear and fill the visible Canvas, place the source into a same-sized sampling Canvas, optionally draw it as a low-opacity backdrop, then read one `ImageData` buffer and draw four-point Diamond paths from the buffer. Scale the visible context once for DPR; do not call `getImageData` per cell.

- [x] **Step 5: Run the focused test**

Run: `pnpm test src/components/media/ascii-image.test.ts`

Expected: PASS.

### Task 2: Build the reusable React component with fallback

**Files:**

- Create: `src/components/media/AsciiImage.tsx`
- Create: `src/components/media/AsciiImage.test.tsx`

**Interfaces:**

- Consumes: `drawAsciiImage` and `resolveAsciiImageOptions` from Task 1.
- Produces: `AsciiImageProps` and `AsciiImage`.

- [x] **Step 1: Write failing component tests**

```tsx
render(<AsciiImage alt="Pedalboard on stage" src="/pedalboard.jpg" />)

expect(screen.getByRole("img", { name: "Pedalboard on stage" })).toHaveAttribute(
  "data-effect",
  "diamond"
)

fireEvent.error(screen.getByTestId("ascii-image-source"))
expect(screen.getByAltText("Pedalboard on stage")).toBeVisible()
```

Add a second test passing `cellSize={14}`, `contrast={1.4}` and `fit="contain"` and verify the component reaches the drawing function with resolved values.

- [x] **Step 2: Run the focused test and observe the missing-component failure**

Run: `pnpm test src/components/media/AsciiImage.test.tsx`

Expected: FAIL because `./AsciiImage` does not exist.

- [x] **Step 3: Implement image loading, resize and drawing**

```ts
export interface AsciiImageProps
  extends Omit<React.ComponentProps<"figure">, "children">,
    AsciiImageOptionsInput {
  src: string
  alt: string
  crossOrigin?: "anonymous" | "use-credentials"
  loading?: "eager" | "lazy"
  fetchPriority?: "high" | "low" | "auto"
}

export function AsciiImage({
  src,
  alt,
  effect = "diamond",
  ...options
}: AsciiImageProps): React.JSX.Element
```

Use:

- a wrapper ref for size;
- a visible Canvas with `role="img"` and `aria-label={alt}`;
- a positioned `<img>` source layer;
- `ResizeObserver` plus `requestAnimationFrame` to coalesce redraws;
- `maxDevicePixelRatio` when sizing Canvas backing pixels;
- component state only for `"loading" | "ready" | "fallback"`;
- `try/catch` around drawing so missing Canvas context or tainted remote images reveal the source `<img>`.

- [x] **Step 4: Run focused tests**

Run: `pnpm test src/components/media/AsciiImage.test.tsx src/components/media/ascii-image.test.ts`

Expected: PASS without console errors.

### Task 3: Add the source photo and integrate the catalog hero

**Files:**

- Copy: `/Users/yangdanping/Downloads/home-banner.jpg`
- Create: `public/images/home/tonebox-pedalboard.jpg`
- Modify: `src/features/pedals/CatalogPage.tsx`
- Modify: `src/features/pedals/components.test.tsx`
- Modify: `src/i18n/translation.ts`

**Interfaces:**

- Consumes: `AsciiImage` from Task 2.
- Produces: a catalog hero before the search section.

- [x] **Step 1: Add a failing catalog-order test**

```ts
const banner = await screen.findByRole("img", {
  name: "舞台上的吉他效果器踏板板",
})
const search = screen.getByRole("searchbox")

expect(
  banner.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING
).toBeTruthy()
expect(banner).toHaveAttribute("data-effect", "diamond")
```

- [x] **Step 2: Run the catalog test and observe the missing-banner failure**

Run: `pnpm test src/features/pedals/components.test.tsx`

Expected: FAIL because the banner role is absent.

- [x] **Step 3: Copy the image unchanged and verify it**

```bash
mkdir -p public/images/home
cp /Users/yangdanping/Downloads/home-banner.jpg \
  public/images/home/tonebox-pedalboard.jpg
shasum -a 256 /Users/yangdanping/Downloads/home-banner.jpg \
  public/images/home/tonebox-pedalboard.jpg
```

Expected: both hashes match; file remains JPEG, `378 × 240`.

- [x] **Step 4: Add translated alternative text and the banner**

Add:

```ts
"catalog.heroAlt": "舞台上的吉他效果器踏板板"
"catalog.heroAlt": "Guitar pedalboard on stage"
```

Render after `<header>`:

```tsx
<AsciiImage
  alt={t("catalog.heroAlt")}
  background="#070707"
  backdropOpacity={0.28}
  cellSize={10}
  className="min-h-64 aspect-[4/3] sm:aspect-[16/7] lg:aspect-[16/5]"
  contrast={1.22}
  fetchPriority="high"
  focalPoint={{ x: 0.5, y: 0.58 }}
  loading="eager"
  src="/images/home/tonebox-pedalboard.jpg"
/>
```

- [x] **Step 5: Run the catalog and component tests**

Run: `pnpm test src/features/pedals/components.test.tsx src/components/media/AsciiImage.test.tsx`

Expected: PASS.

### Task 4: Verify behavior and visual quality

**Files:**

- Verify and refine: `src/components/media/AsciiImage.tsx`
- Verify and refine: `src/components/media/ascii-image.ts`
- Verify and refine: `src/features/pedals/CatalogPage.tsx`

**Interfaces:**

- Consumes: the complete banner feature.
- Produces: a verified safe checkpoint.

- [x] **Step 1: Run the complete frontend gate**

Run: `pnpm test && pnpm lint && pnpm typecheck && pnpm build`

Expected: all commands exit `0`.

- [x] **Step 2: Inspect desktop and mobile**

Check the live app at `http://localhost:5174/` at desktop width and `390 × 844`:

- Diamond rendering is recognizable and crisp;
- the pedalboard remains the visual focus;
- search and filters follow the banner;
- no horizontal overflow;
- Chinese and English alternative text are correct;
- light and dark themes do not reduce canvas contrast;
- the browser console has no warning or error.

- [x] **Step 3: Verify the source fallback**

Temporarily use an invalid image URL in browser-controlled runtime or rely on the focused component test. Confirm the original-image fallback behavior and restore the real source before committing.

- [x] **Step 4: Inspect repository boundaries**

Run:

```bash
git diff --check
git status --short
```

Confirm `.superpowers/` and `.vscode/` remain untracked and unstaged.

- [x] **Step 5: Commit**

```bash
git add \
  docs/superpowers/plans/2026-07-23-tonebox-diamond-hero.md \
  public/images/home/tonebox-pedalboard.jpg \
  src/components/media \
  src/features/pedals/CatalogPage.tsx \
  src/features/pedals/components.test.tsx \
  src/i18n/translation.ts
git commit -m "feat(catalog): add diamond pedalboard hero"
```

### Task 5: Full-Bleed Hero Follow-up

**Files:**

- Modify: `src/features/pedals/CatalogPage.tsx`
- Modify: `src/features/pedals/ToneBoxBrand.tsx`
- Test: `src/features/pedals/components.test.tsx`

**Interfaces:**

- Consumes: the Diamond hero delivered by Tasks 1–4.
- Produces: a full-width top hero with a transparent overlaid catalog header and a separate centered catalog-content container.

- [x] **Step 1: Add a failing structural test**

Assert that `catalog-hero` contains the accessible banner and `header`, that the header is `absolute` and `bg-transparent`, and that the search input belongs to `catalog-content` rather than the hero.

- [x] **Step 2: Verify the old contained layout fails**

Run: `pnpm test src/features/pedals/components.test.tsx`

Expected: FAIL because `catalog-hero` is absent.

- [x] **Step 3: Split the page into full-width hero and centered content**

Move `AsciiImage` and the absolute Header into a top-level `relative isolate w-full` section. Keep search, filters, errors and product results inside the existing `max-w-7xl` width.

- [x] **Step 4: Add the overlay brand appearance**

Add `appearance="overlay"` to `ToneBoxBrand`; use white strokes/text and `fill-black/55` for the central brand plane so light and dark page themes render identically over the image.

- [x] **Step 5: Verify tests and real layouts**

Run the focused component test, then inspect desktop and `390 × 844` in light and dark themes. Confirm the hero touches both horizontal edges and the top edge, Header remains readable, horizontal overflow is absent and browser logs have no warning or error.
