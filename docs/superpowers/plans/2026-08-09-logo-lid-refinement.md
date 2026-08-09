# ToneBox Logo Lid Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render the ToneBox icon lids as 25%-shorter straight triangular flaps while preserving their current angles.

**Architecture:** Keep `ToneBoxBrand` as the only brand component and change only its two lid paths. Add stable test ids for the lids, box body, and note so a focused component test can protect geometry and SVG paint order.

**Tech Stack:** React 19, inline SVG, TypeScript, Vitest, Testing Library.

## Global Constraints

- Keep the box body, musical note, viewBox, stroke width, color behavior, responsive size, and ToneBox wordmark unchanged.
- Draw both folded lids before the box body so they remain visually behind it.
- Each lid must use two direct diagonal segments with no vertical segment.
- Scale both endpoints of each lid to 75% around its top hinge point so its angles remain unchanged.
- Do not modify login layout, ASCII animation, authentication, or catalog behavior.

---

### Task 1: Protect the revised Logo geometry

**Files:**

- Create: `src/features/pedals/ToneBoxBrand.test.tsx`
- Modify: `src/features/pedals/ToneBoxBrand.tsx`

**Interfaces:**

- Consumes: `ToneBoxBrand({ appearance?, className? })`.
- Produces: test ids `tonebox-brand-lid-left`, `tonebox-brand-lid-right`, `tonebox-brand-body`, and `tonebox-brand-note`.

- [ ] **Step 1: Write a failing component test**

```tsx
render(<ToneBoxBrand />)
const leftLid = screen.getByTestId("tonebox-brand-lid-left")
const rightLid = screen.getByTestId("tonebox-brand-lid-right")
const body = screen.getByTestId("tonebox-brand-body")
const note = screen.getByTestId("tonebox-brand-note")

expect(leftLid).toHaveAttribute("d", "M14 28 6.5 40.75 14 42.25")
expect(rightLid).toHaveAttribute("d", "M50 28 57.5 40.75 50 42.25")
expect(note).toHaveAttribute("d", "M36 2v23M36 2l12 4v10")
expect(leftLid.compareDocumentPosition(body)).toBe(
  Node.DOCUMENT_POSITION_FOLLOWING
)
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run: `pnpm test src/features/pedals/ToneBoxBrand.test.tsx`

Expected: FAIL because the lid and invariant test ids do not exist.

- [ ] **Step 3: Replace only the two lid paths and label invariant paths**

```tsx
<path data-testid="tonebox-brand-lid-left" d="M14 28 6.5 40.75 14 42.25" />
<path data-testid="tonebox-brand-lid-right" d="M50 28 57.5 40.75 50 42.25" />
<path data-testid="tonebox-brand-body" d="M14 28v19l18 10V39M50 28v19L32 57" />
<path data-testid="tonebox-brand-note" d="M36 2v23M36 2l12 4v10" />
```

- [ ] **Step 4: Re-run the focused test and confirm GREEN**

Run: `pnpm test src/features/pedals/ToneBoxBrand.test.tsx`

Expected: the focused test passes with no warnings.

- [ ] **Step 5: Inspect the Logo at desktop and mobile sizes**

Run the local app and inspect `/login` at 1440×900 and 390×844.

Expected: both lids are visibly shorter but retain the previous slopes, read as straight triangular flaps, and remain legible at the existing 44–48px size.

- [ ] **Step 6: Run complete verification**

Run: `pnpm test && pnpm typecheck && pnpm lint && pnpm build && git diff --check`

Expected: all commands exit with status 0 and only the requested Logo geometry, its test, and design records are added to the existing login-page worktree changes.
