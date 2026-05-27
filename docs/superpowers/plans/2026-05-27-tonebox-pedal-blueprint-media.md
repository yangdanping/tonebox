# ToneBox Pedal Blueprint Media Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the temporary pedal placeholder with a real-image-first media layer and a Boss RV-6 inspired industrial blueprint fallback for catalog cards and detail pages.

**Architecture:** Add a small data-driven SVG blueprint system under `src/features/pedals`, keeping the existing catalog API and React Query flow unchanged. Use pure TypeScript helpers for template selection and projection math, then layer React components for image fallback, static thumbnails, detail callouts, and constrained yaw dragging. Build in two milestones: first make static media replacement safe and reviewable, then add detail interactivity.

**Tech Stack:** React 19, TypeScript, Vite 8, Tailwind CSS 4 utilities, Vitest, Testing Library, jsdom, pnpm.

---

## File Structure

- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-templates.ts`
  - Create template types, the `boss-rv-6` template, and a generic compact fallback.
  - Store controls, structural callouts, body proportions, label copy, and default callout order.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-geometry.ts`
  - Create deterministic projection helpers for 45-degree blueprint points and bounded yaw changes.
  - Keep math testable outside React.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-visual-config.ts`
  - Create safe template resolution from `Pedal` data and `visualConfig`.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint.test.ts`
  - Create unit tests for template resolution, invalid config handling, and projection behavior.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
  - Create the SVG blueprint renderer for `thumbnail` and `detail` variants.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprintCallouts.tsx`
  - Create detail-only callout rendering and interaction state.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
  - Create the media entry point that chooses real image or blueprint fallback.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalVisual.tsx`
  - Replace or reduce to a compatibility wrapper around `PedalMedia`, then remove direct old placeholder logic.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalCard.tsx`
  - Use `PedalMedia` with `variant="thumbnail"`.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`
  - Use `PedalMedia` with `variant="detail"`.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`
  - Add media and blueprint component coverage near the existing catalog/detail tests.

## Milestone Policy

Implementation should use `@test-driven-development` for each behavior change, `@frontend-design` for the SVG/media UI work, `@browser:browser` for the milestone visual checks, and `@verification-before-completion` before claiming any milestone or final completion.

Stop at the first safe pause point after Task 2.

At that point:

- template resolution is tested;
- catalog cards no longer use the cheap placeholder when no image exists;
- real image priority and image error fallback are tested;
- detail pages can still render without the new interaction layer;
- no timer or drag behavior has been introduced yet.

Before continuing past this milestone, run the listed checks, open the app in the browser, and ask the user to review screenshots or the live page.

Stop again after Task 4 for a second milestone check before final polish.

## Task 1: Add Blueprint Templates And Safe Resolver

**Files:**
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-templates.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint-geometry.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-visual-config.ts`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/pedal-blueprint.test.ts`

- [ ] **Step 1: Write failing resolver and geometry tests**

Create `pedal-blueprint.test.ts` with focused tests:

```ts
import { describe, expect, it } from "vitest"

import { projectBlueprintPoint, resolveYaw } from "./pedal-blueprint-geometry"
import { getBlueprintTemplate } from "./pedal-visual-config"
import type { Pedal } from "./pedals.types"

const rv6: Pedal = {
  id: 6,
  slug: "boss-rv-6",
  brand: "Boss",
  model: "RV-6",
  description: "Compact reverb pedal.",
  dailyRate: "45.00",
  depositAmount: "600.00",
  stockCount: 1,
  imageUrl: null,
  imageAlt: "Boss RV-6 pedal",
  assetSource: "generated",
  audioPreset: {},
  visualConfig: {},
  isActive: true,
  type: { id: 1, slug: "reverb", name: "Reverb" },
  toneTags: [],
}

describe("pedal blueprint data", () => {
  it("selects the Boss RV-6 template from brand and model", () => {
    expect(getBlueprintTemplate(rv6).id).toBe("boss-rv-6")
  })

  it("uses the generic compact template for unknown pedals", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        brand: "Unknown",
        model: "Mystery Box",
      }).id
    ).toBe("generic-compact")
  })

  it("ignores invalid visualConfig template values", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        visualConfig: { blueprintTemplate: "../bad-template" },
      }).id
    ).toBe("boss-rv-6")
  })

  it("allows a known visualConfig template override", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        visualConfig: { blueprintTemplate: "generic-compact" },
      }).id
    ).toBe("generic-compact")
  })

  it("projects anchors differently as yaw changes", () => {
    const defaultPoint = projectBlueprintPoint({ x: 40, y: 20, z: 8 }, 0)
    const turnedPoint = projectBlueprintPoint({ x: 40, y: 20, z: 8 }, 18)

    expect(turnedPoint.x).not.toBe(defaultPoint.x)
    expect(turnedPoint.y).not.toBe(defaultPoint.y)
  })

  it("bounds yaw to the readable drag range", () => {
    expect(resolveYaw(100)).toBe(24)
    expect(resolveYaw(-100)).toBe(-24)
  })
})
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run:

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts
```

Expected: FAIL because the new modules do not exist yet.

- [ ] **Step 3: Implement template data**

Create `pedal-blueprint-templates.ts` with these exported types and data. Keep values normalized so SVG rendering can scale them later:

```ts
export type BlueprintCalloutKind = "knob" | "structure"

export interface BlueprintPoint3D {
  x: number
  y: number
  z: number
}

export interface BlueprintControl {
  id: string
  label: string
  description: string
  kind: BlueprintCalloutKind
  anchor: BlueprintPoint3D
  radius?: number
}

export interface BlueprintTemplate {
  id: "boss-rv-6" | "generic-compact"
  name: string
  body: {
    width: number
    height: number
    depth: number
    cornerRadius: number
  }
  controls: BlueprintControl[]
  stableCallouts: BlueprintControl[]
  rotationOrder: string[]
}

export const bossRv6Template: BlueprintTemplate = {
  id: "boss-rv-6",
  name: "Boss RV-6 compact reverb",
  body: { width: 73, height: 129, depth: 59, cornerRadius: 6 },
  controls: [
    {
      id: "e-level",
      label: "E.LEVEL",
      description: "Balances the reverb effect level against the dry signal.",
      kind: "knob",
      anchor: { x: -27, y: -38, z: 33 },
      radius: 8,
    },
    {
      id: "tone",
      label: "TONE",
      description: "Shapes how bright or dark the reverb tail feels.",
      kind: "knob",
      anchor: { x: -9, y: -38, z: 33 },
      radius: 8,
    },
    {
      id: "time",
      label: "TIME",
      description: "Controls the length of the reverb decay.",
      kind: "knob",
      anchor: { x: 9, y: -38, z: 33 },
      radius: 8,
    },
    {
      id: "mode",
      label: "MODE",
      description: "Selects the RV-6 reverb algorithm.",
      kind: "knob",
      anchor: { x: 27, y: -38, z: 33 },
      radius: 8,
    },
  ],
  stableCallouts: [
    {
      id: "io-jacks",
      label: "Stereo I/O",
      description: "Dual input and output jacks support mono or stereo routing.",
      kind: "structure",
      anchor: { x: 38, y: -8, z: 18 },
    },
    {
      id: "pedal-switch",
      label: "Pedal switch",
      description: "Large lower switch area for stage-friendly bypass control.",
      kind: "structure",
      anchor: { x: 0, y: 34, z: 16 },
    },
    {
      id: "exp-dc",
      label: "EXP / DC",
      description: "External control and 9V power live along the body edges.",
      kind: "structure",
      anchor: { x: 36, y: -48, z: 24 },
    },
  ],
  rotationOrder: ["e-level", "tone", "time", "mode"],
}

export const genericCompactTemplate: BlueprintTemplate = {
  ...bossRv6Template,
  id: "generic-compact",
  name: "Generic compact pedal",
  controls: bossRv6Template.controls.slice(0, 3).map((control, index) => ({
    ...control,
    id: ["knob-a", "knob-b", "knob-c"][index],
    label: ["LEVEL", "TONE", "TIME"][index],
  })),
  stableCallouts: bossRv6Template.stableCallouts.slice(0, 2),
  rotationOrder: ["knob-a", "knob-b", "knob-c"],
}

export const blueprintTemplates = {
  "boss-rv-6": bossRv6Template,
  "generic-compact": genericCompactTemplate,
} satisfies Record<BlueprintTemplate["id"], BlueprintTemplate>
```

- [ ] **Step 4: Implement projection helpers**

Create `pedal-blueprint-geometry.ts`:

```ts
import type { BlueprintPoint3D } from "./pedal-blueprint-templates"

export interface BlueprintPoint2D {
  x: number
  y: number
}

const MAX_YAW = 24
const DEFAULT_YAW_DEGREES = 45
const DEPTH_LIFT = 0.62

function degreesToRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

export function resolveYaw(yaw: number) {
  return Math.max(-MAX_YAW, Math.min(MAX_YAW, yaw))
}

export function projectBlueprintPoint(point: BlueprintPoint3D, yaw: number): BlueprintPoint2D {
  const angle = degreesToRadians(DEFAULT_YAW_DEGREES + resolveYaw(yaw))
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin * 0.42 + point.y * cos * 0.42 - point.z * DEPTH_LIFT,
  }
}
```

- [ ] **Step 5: Implement safe visual config resolution**

Create `pedal-visual-config.ts`:

```ts
import type { Pedal } from "./pedals.types"
import {
  blueprintTemplates,
  genericCompactTemplate,
  type BlueprintTemplate,
} from "./pedal-blueprint-templates"

function isKnownTemplate(value: unknown): value is BlueprintTemplate["id"] {
  return typeof value === "string" && value in blueprintTemplates
}

function normalizeToken(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "-")
}

export function getBlueprintTemplate(pedal: Pedal): BlueprintTemplate {
  const override = pedal.visualConfig.blueprintTemplate

  if (isKnownTemplate(override)) {
    return blueprintTemplates[override]
  }

  const brand = normalizeToken(pedal.brand)
  const model = normalizeToken(pedal.model)

  if (brand === "boss" && model === "rv-6") {
    return blueprintTemplates["boss-rv-6"]
  }

  return genericCompactTemplate
}
```

- [ ] **Step 6: Run focused tests and commit**

Run:

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts
```

Expected: PASS.

Commit:

```bash
git add src/features/pedals/pedal-blueprint-templates.ts src/features/pedals/pedal-blueprint-geometry.ts src/features/pedals/pedal-visual-config.ts src/features/pedals/pedal-blueprint.test.ts
git commit -m "feat: add pedal blueprint template data"
```

## Task 2: Replace Placeholder With Static Blueprint Media

**Files:**
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalVisual.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalCard.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **Step 1: Write failing media tests**

Add a Boss RV-6 fixture to `components.test.tsx`:

```tsx
const bossRv6: Pedal = {
  ...dispatchMaster,
  id: 6,
  slug: "boss-rv-6",
  brand: "Boss",
  model: "RV-6",
  description: "Compact reverb pedal.",
  imageUrl: null,
  imageAlt: "Boss RV-6 pedal",
  visualConfig: {},
  type: { id: 3, slug: "reverb", name: "Reverb" },
  toneTags: [{ id: 8, slug: "ambient", name: "Ambient", color: "#0f766e" }],
}
```

Add tests:

```tsx
it("renders a Boss RV-6 blueprint thumbnail when no image exists", async () => {
  vi.mocked(listPedals).mockResolvedValue([bossRv6])

  renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

  expect(await screen.findByRole("group", { name: "Boss RV-6 blueprint" })).toBeInTheDocument()
  expect(screen.queryByText("E.LEVEL")).not.toBeInTheDocument()
})

it("renders a real image before blueprint fallback", async () => {
  vi.mocked(listPedals).mockResolvedValue([
    {
      ...bossRv6,
      imageUrl: "https://assets.example/rv-6.jpg",
      imageAlt: "Actual Boss RV-6 rental unit",
    },
  ])

  renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

  const image = await screen.findByRole("img", { name: "Actual Boss RV-6 rental unit" })
  expect(image).toHaveAttribute("src", "https://assets.example/rv-6.jpg")
  expect(screen.queryByRole("group", { name: "Boss RV-6 blueprint" })).not.toBeInTheDocument()
})

it("falls back to the blueprint when the real image fails", async () => {
  vi.mocked(listPedals).mockResolvedValue([
    {
      ...bossRv6,
      imageUrl: "https://assets.example/missing.jpg",
      imageAlt: "Broken Boss RV-6 rental unit",
    },
  ])

  renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

  fireEvent.error(await screen.findByRole("img", { name: "Broken Boss RV-6 rental unit" }))

  expect(screen.getByRole("group", { name: "Boss RV-6 blueprint" })).toBeInTheDocument()
})
```

- [ ] **Step 2: Run focused tests and verify they fail**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because `PedalMedia` and the blueprint renderer do not exist yet.

- [ ] **Step 3: Implement static `PedalBlueprint`**

Create `PedalBlueprint.tsx`. First version only needs static rendering, but accept future props now:

```tsx
import * as React from "react"

import { projectBlueprintPoint } from "./pedal-blueprint-geometry"
import type { BlueprintTemplate } from "./pedal-blueprint-templates"
import type { Pedal } from "./pedals.types"

export function PedalBlueprint({
  pedal,
  template,
  variant,
  yaw = 0,
}: {
  pedal: Pedal
  template: BlueprintTemplate
  variant: "thumbnail" | "detail"
  yaw?: number
}) {
  const controls = template.controls
  const showLabels = variant === "detail"

  return (
    <div
      aria-label={`${pedal.brand} ${pedal.model} blueprint`}
      className="relative flex aspect-[4/3] min-h-36 items-center justify-center overflow-hidden rounded-md border border-cyan-950/10 bg-[#eef6f3] p-4 text-cyan-950 dark:border-cyan-200/15 dark:bg-[#132622] dark:text-cyan-100"
      role="group"
    >
      <div className="absolute inset-0 bg-[linear-gradient(rgb(43_95_113_/_0.11)_1px,transparent_1px),linear-gradient(90deg,rgb(43_95_113_/_0.11)_1px,transparent_1px)] bg-[size:18px_18px]" />
      <svg
        aria-hidden="true"
        className="relative z-10 h-full w-full"
        viewBox="-90 -82 180 150"
      >
        <path d="M -48 -44 L 24 -62 L 64 -36 L -8 -18 Z" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M -48 -44 L -48 42 L -8 68 L -8 -18" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M -8 68 L 64 44 L 64 -36" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M -56 -56 H -20 M 54 -52 H 78 M -66 34 H -46" stroke="currentColor" strokeDasharray="6 6" strokeOpacity="0.62" strokeWidth="1.5" />
        {controls.map((control) => {
          const point = projectBlueprintPoint(control.anchor, yaw)
          return (
            <g key={control.id}>
              <circle
                cx={point.x}
                cy={point.y}
                fill="none"
                r={control.radius ?? 7}
                stroke="currentColor"
                strokeWidth="2"
              />
              {showLabels ? (
                <text
                  fill="currentColor"
                  fontSize="6"
                  fontWeight="700"
                  textAnchor="middle"
                  x={point.x}
                  y={point.y - 13}
                >
                  {control.label}
                </text>
              ) : null}
            </g>
          )
        })}
        <path d="M -28 30 C -18 18 18 18 28 31 C 36 43 22 57 0 58 C -22 57 -36 43 -28 30 Z" fill="none" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    </div>
  )
}
```

Keep the old placeholder out of this component. It is acceptable for this first renderer to be visually simple; refinement comes in later tasks.

- [ ] **Step 4: Implement `PedalMedia` with image fallback**

Create `PedalMedia.tsx`:

```tsx
import * as React from "react"

import { getBlueprintTemplate } from "./pedal-visual-config"
import type { Pedal } from "./pedals.types"
import { PedalBlueprint } from "./PedalBlueprint"

export function PedalMedia({
  pedal,
  variant,
}: {
  pedal: Pedal
  variant: "thumbnail" | "detail"
}) {
  const [imageFailed, setImageFailed] = React.useState(false)
  const template = getBlueprintTemplate(pedal)

  React.useEffect(() => {
    setImageFailed(false)
  }, [pedal.imageUrl])

  if (pedal.imageUrl && !imageFailed) {
    return (
      <div className="relative aspect-[4/3] min-h-36 overflow-hidden rounded-md border border-foreground/10 bg-muted">
        <img
          alt={pedal.imageAlt}
          className="h-full w-full object-cover"
          onError={() => setImageFailed(true)}
          src={pedal.imageUrl}
        />
      </div>
    )
  }

  return <PedalBlueprint pedal={pedal} template={template} variant={variant} />
}
```

- [ ] **Step 5: Wire media entry points**

Replace old placeholder usage:

```tsx
// PedalCard.tsx
import { PedalMedia } from "./PedalMedia"

<PedalMedia pedal={pedal} variant="thumbnail" />
```

```tsx
// PedalDetailPage.tsx
import { PedalMedia } from "./PedalMedia"

<PedalMedia pedal={pedalQuery.data} variant="detail" />
```

Keep `PedalVisual.tsx` as a wrapper only if old imports remain during the patch:

```tsx
import type { Pedal } from "./pedals.types"
import { PedalMedia } from "./PedalMedia"

export function PedalVisual({ pedal }: { pedal: Pedal }) {
  return <PedalMedia pedal={pedal} variant="thumbnail" />
}
```

- [ ] **Step 6: Run focused tests and commit**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx src/features/pedals/pedal-blueprint.test.ts
```

Expected: PASS.

Commit:

```bash
git add src/features/pedals/PedalBlueprint.tsx src/features/pedals/PedalMedia.tsx src/features/pedals/PedalVisual.tsx src/features/pedals/PedalCard.tsx src/features/pedals/PedalDetailPage.tsx src/features/pedals/components.test.tsx
git commit -m "feat: add pedal blueprint media fallback"
```

## Milestone 1: Safe Pause Check After Static Media

**Files:**
- No code changes expected.

- [ ] **Step 1: Run focused checks**

Run:

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts src/features/pedals/components.test.tsx src/App.test.tsx
pnpm build
```

Expected: all pass.

- [ ] **Step 2: Start or reuse the local dev server**

Run:

```bash
pnpm dev -- --host 127.0.0.1
```

Expected: Vite serves the app, usually at `http://127.0.0.1:5173/`.

- [ ] **Step 3: Browser milestone review**

Open the app in the in-app browser and inspect:

- catalog card for a no-image pedal shows a blueprint, not the old placeholder;
- a pedal with `imageUrl` still shows the real image;
- image error fallback can be manually simulated from tests;
- no text overlaps in the card thumbnail;
- detail page still loads and shows the static detail blueprint without interaction.

- [ ] **Step 4: Pause for user review**

Stop coding and report:

- changed files and commits so far;
- test/build output;
- browser URL;
- screenshot observations;
- remaining tasks.

Do not proceed to Task 3 until the user confirms the static media milestone.

## Task 3: Add Detail Callout Rotation And Hover Targets

**Files:**
- Create: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprintCallouts.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **Step 1: Write failing callout interaction tests**

Add tests to `components.test.tsx`:

```tsx
it("renders detail blueprint callouts with hoverable anchor circles", async () => {
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  expect(await screen.findByRole("button", { name: /E.LEVEL/ })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /TONE/ })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /Stereo I\/O/ })).toBeInTheDocument()
  expect(screen.getByLabelText("E.LEVEL anchor")).toBeInTheDocument()
})

it("rotates knob callouts every 3 seconds", async () => {
  vi.useFakeTimers()
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  expect(await screen.findByRole("button", { name: /E.LEVEL/ })).toHaveAttribute("aria-pressed", "true")

  vi.advanceTimersByTime(3000)

  await waitFor(() => {
    expect(screen.getByRole("button", { name: /TONE/ })).toHaveAttribute("aria-pressed", "true")
  })

  vi.useRealTimers()
})

it("pauses rotation and switches callouts on hover", async () => {
  vi.useFakeTimers()
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  fireEvent.mouseEnter(await screen.findByLabelText("TIME anchor"))

  expect(screen.getByRole("button", { name: /TIME/ })).toHaveAttribute("aria-pressed", "true")

  vi.advanceTimersByTime(6000)

  expect(screen.getByRole("button", { name: /TIME/ })).toHaveAttribute("aria-pressed", "true")
  vi.useRealTimers()
})
```

Ensure cleanup restores fake timers in `afterEach` if needed:

```tsx
vi.useRealTimers()
```

- [ ] **Step 2: Run focused tests and verify they fail**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because callout buttons and anchor circles are not rendered yet.

- [ ] **Step 3: Implement reduced-motion helper inside callout component**

In `PedalBlueprintCallouts.tsx`, create a small hook:

```tsx
function usePrefersReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = React.useState(false)

  React.useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)")

    if (!media) {
      return
    }

    setPrefersReducedMotion(media.matches)
    const handleChange = () => setPrefersReducedMotion(media.matches)
    media.addEventListener("change", handleChange)

    return () => media.removeEventListener("change", handleChange)
  }, [])

  return prefersReducedMotion
}
```

- [ ] **Step 4: Implement callout state and event behavior**

Create `PedalBlueprintCallouts.tsx` with props:

```tsx
import * as React from "react"

import type { BlueprintPoint2D } from "./pedal-blueprint-geometry"
import type { BlueprintControl } from "./pedal-blueprint-templates"

interface ProjectedCallout extends BlueprintControl {
  point: BlueprintPoint2D
}

export function PedalBlueprintCallouts({
  controls,
  stableCallouts,
  rotationOrder,
}: {
  controls: ProjectedCallout[]
  stableCallouts: ProjectedCallout[]
  rotationOrder: string[]
}) {
  const prefersReducedMotion = usePrefersReducedMotion()
  const [activeId, setActiveId] = React.useState(rotationOrder[0])
  const [paused, setPaused] = React.useState(false)

  React.useEffect(() => {
    if (paused || prefersReducedMotion || rotationOrder.length === 0) {
      return
    }

    const timer = window.setInterval(() => {
      setActiveId((current) => {
        const currentIndex = rotationOrder.indexOf(current)
        const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % rotationOrder.length
        return rotationOrder[nextIndex]
      })
    }, 3000)

    return () => window.clearInterval(timer)
  }, [paused, prefersReducedMotion, rotationOrder])

  const allCallouts = [...controls, ...stableCallouts]

  return (
    <g>
      {allCallouts.map((callout, index) => {
        const isActive = activeId === callout.id
        const targetX = callout.kind === "structure" ? 66 : 58
        const targetY = -44 + index * 18

        return (
          <g key={callout.id}>
            <line
              stroke="currentColor"
              strokeDasharray={callout.kind === "structure" ? "4 5" : undefined}
              strokeOpacity={isActive ? 1 : 0.44}
              strokeWidth={isActive ? 2 : 1.3}
              x1={callout.point.x}
              x2={targetX}
              y1={callout.point.y}
              y2={targetY}
            />
            <foreignObject height="28" width="92" x={targetX - 4} y={targetY - 14}>
              <button
                aria-pressed={isActive}
                className="h-7 rounded-full border border-current bg-background/90 px-2 text-[10px] font-semibold text-current shadow-sm"
                onBlur={() => setPaused(false)}
                onClick={() => {
                  setActiveId(callout.id)
                  setPaused(true)
                }}
                onFocus={() => {
                  setActiveId(callout.id)
                  setPaused(true)
                }}
                onMouseEnter={() => {
                  setActiveId(callout.id)
                  setPaused(true)
                }}
                onMouseLeave={() => setPaused(false)}
                type="button"
              >
                {callout.label}
              </button>
            </foreignObject>
            <circle
              aria-label={`${callout.label} anchor`}
              fill={isActive ? "currentColor" : "var(--background)"}
              onClick={() => {
                setActiveId(callout.id)
                setPaused(true)
              }}
              onMouseEnter={() => {
                setActiveId(callout.id)
                setPaused(true)
              }}
              onMouseLeave={() => setPaused(false)}
              r={5.5}
              role="button"
              stroke="currentColor"
              strokeWidth="2"
              tabIndex={0}
              cx={callout.point.x}
              cy={callout.point.y}
            />
          </g>
        )
      })}
    </g>
  )
}
```

If jsdom has trouble querying SVG `circle role="button"`, keep the `aria-label` and use `getByLabelText` in tests.

- [ ] **Step 5: Render projected detail callouts from `PedalBlueprint`**

In `PedalBlueprint.tsx`, derive projected controls:

```tsx
const projectedControls = template.controls.map((control) => ({
  ...control,
  point: projectBlueprintPoint(control.anchor, yaw),
}))
const projectedStableCallouts = template.stableCallouts.map((callout) => ({
  ...callout,
  point: projectBlueprintPoint(callout.anchor, yaw),
}))
```

Render callouts only in detail variant:

```tsx
{variant === "detail" ? (
  <PedalBlueprintCallouts
    controls={projectedControls}
    rotationOrder={template.rotationOrder}
    stableCallouts={projectedStableCallouts}
  />
) : null}
```

- [ ] **Step 6: Run focused tests and commit**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: PASS.

Commit:

```bash
git add src/features/pedals/PedalBlueprintCallouts.tsx src/features/pedals/PedalBlueprint.tsx src/features/pedals/components.test.tsx
git commit -m "feat: add pedal blueprint callouts"
```

## Task 4: Add Detail Yaw Drag And Projection-Following Callouts

**Files:**
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **Step 1: Write failing drag test**

Add a test:

```tsx
it("updates the detail blueprint yaw with bounded horizontal drag", async () => {
  vi.mocked(getPedal).mockResolvedValue(bossRv6)

  renderWithQueryClient(<PedalDetailPage id={6} onNavigate={vi.fn()} />)

  const blueprint = await screen.findByRole("group", { name: "Boss RV-6 blueprint" })
  const before = screen.getByLabelText("E.LEVEL anchor").getAttribute("cx")

  fireEvent.pointerDown(blueprint, { clientX: 100, pointerId: 1 })
  fireEvent.pointerMove(blueprint, { clientX: 180, pointerId: 1 })
  fireEvent.pointerUp(blueprint, { pointerId: 1 })

  expect(screen.getByLabelText("E.LEVEL anchor").getAttribute("cx")).not.toBe(before)
})
```

- [ ] **Step 2: Run focused test and verify it fails**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because the detail blueprint does not handle pointer drag yet.

- [ ] **Step 3: Add yaw state only for detail variant**

In `PedalBlueprint.tsx`, add local pointer state:

```tsx
const [yawValue, setYawValue] = React.useState(yaw)
const dragStart = React.useRef<{ x: number; yaw: number } | null>(null)
const currentYaw = variant === "detail" ? yawValue : yaw
```

Use `currentYaw` for all projected points.

- [ ] **Step 4: Add bounded pointer handlers to the outer blueprint region**

Attach handlers to the root `div` only for detail mode:

```tsx
onPointerDown={(event) => {
  if (variant !== "detail") return
  dragStart.current = { x: event.clientX, yaw: currentYaw }
  event.currentTarget.setPointerCapture(event.pointerId)
}}
onPointerMove={(event) => {
  if (variant !== "detail" || !dragStart.current) return
  const delta = (event.clientX - dragStart.current.x) / 4
  setYawValue(resolveYaw(dragStart.current.yaw + delta))
}}
onPointerUp={() => {
  dragStart.current = null
}}
```

Add a detail-only cursor class such as `cursor-grab active:cursor-grabbing`.

- [ ] **Step 5: Run tests and commit**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx src/features/pedals/pedal-blueprint.test.ts
```

Expected: PASS.

Commit:

```bash
git add src/features/pedals/PedalBlueprint.tsx src/features/pedals/PedalMedia.tsx src/features/pedals/components.test.tsx
git commit -m "feat: add draggable pedal blueprint detail"
```

## Milestone 2: Interactive Detail Check

**Files:**
- No code changes expected.

- [ ] **Step 1: Run focused verification**

Run:

```bash
pnpm test src/features/pedals/pedal-blueprint.test.ts src/features/pedals/components.test.tsx src/App.test.tsx
pnpm build
```

Expected: all pass.

- [ ] **Step 2: Browser milestone review**

Open the app in the in-app browser and verify:

- detail page default view is readable at a 45-degree top-down angle;
- knob callout active state rotates every 3 seconds;
- hover on the highlighted anchor circle switches and pauses the explanation;
- stable structure callouts remain visible but do not participate in the knob rotation;
- dragging left/right changes the pedal projection and callouts follow the anchors;
- mobile width does not overlap labels with the pedal body.

- [ ] **Step 3: Pause for user review**

Stop coding and report the test/build output, interaction observations, and any visual compromises before final polish.

## Task 5: Final Polish, Accessibility, And Full Verification

**Files:**
- Modify as needed: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprint.tsx`
- Modify as needed: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalBlueprintCallouts.tsx`
- Modify as needed: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalMedia.tsx`
- Modify as needed: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`

- [ ] **Step 1: Add reduced-motion test if not already covered**

If Task 3 did not add it, add a test that stubs `window.matchMedia` to return `matches: true`, advances fake timers, and verifies the active knob does not rotate.

- [ ] **Step 2: Tighten accessibility and responsive styling**

Check:

- the generated blueprint has one clear accessible label;
- callout buttons have visible focus states;
- anchor circles have large enough hit areas;
- `aria-pressed` is present on explanation buttons;
- text does not overflow in card thumbnails or detail callouts;
- dark mode colors remain legible without turning into a neon-heavy palette.

- [ ] **Step 3: Run full frontend verification**

Run:

```bash
pnpm test
pnpm lint
pnpm build
```

Expected: all pass.

- [ ] **Step 4: Browser verification**

Use the in-app browser to verify:

- desktop catalog at `http://127.0.0.1:5173/`;
- desktop detail route for an RV-6 pedal;
- mobile viewport around 390 px wide;
- no blank SVG, broken image, text overlap, or runaway callout positions;
- yaw drag and hover/tap interactions work after a fresh reload.

- [ ] **Step 5: Commit final polish**

Commit only files changed in this final task:

```bash
git add src/features/pedals/PedalBlueprint.tsx src/features/pedals/PedalBlueprintCallouts.tsx src/features/pedals/PedalMedia.tsx src/features/pedals/components.test.tsx
git commit -m "chore: polish pedal blueprint media"
```

Skip this commit if Task 5 only ran verification and made no file changes.

## Final Completion Criteria

- All tests in `pnpm test` pass.
- `pnpm lint` passes.
- `pnpm build` passes.
- Catalog cards use real images first and blueprint fallback second.
- Image error fallback visibly swaps to blueprint.
- Boss RV-6 maps to the RV-6 template.
- Unknown pedals map to generic compact.
- Detail page shows rotating knob callouts and stable structure callouts.
- Anchor circles are visible and easy to hover/tap.
- Dragging changes yaw while callouts follow projected anchors.
- Reduced-motion users do not get automatic callout rotation.
- Browser checks pass on desktop and mobile.
