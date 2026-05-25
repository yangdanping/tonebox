# ToneBox Rentable Catalog Availability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the catalog list show only currently rentable pedals while allowing direct detail pages for active out-of-stock pedals.

**Architecture:** Keep the existing frontend-led `availableOnly=true` list behavior, but remove the visible control that would expose out-of-stock catalog items. Keep detail fetching by id unchanged and infer availability from `stockCount` in the detail UI. Add backend route tests to pin the contract that detail lookup does not apply stock filtering.

**Tech Stack:** React 19, Vite 8, Vitest, Testing Library, Hono, PostgreSQL repository layer, pnpm.

---

## File Structure

- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/CatalogPage.tsx`
  - Remove the visible available-only checkbox and hard-code list filters to `availableOnly: true`.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`
  - Render human-readable detail availability text from `stockCount`.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`
  - Add focused component tests for hidden catalog availability control and out-of-stock detail copy.
- `/Users/yangdanping/Desktop/personal_project/tonebox/src/App.test.tsx`
  - Keep app-level behavior aligned with the catalog default if existing assertions need updating.
- `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/pedals/pedals.routes.test.ts`
  - Add a route contract test proving detail lookup still returns an active pedal with `stockCount: 0`.

## Task 1: Lock Catalog List To Rentable Inventory

**Files:**
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/CatalogPage.tsx`
- Possibly modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/App.test.tsx`

- [ ] **Step 1: Write the failing component test**

Add a test in `components.test.tsx` that renders `CatalogPage`, waits for data, verifies `listPedals` was called with `availableOnly: true`, and verifies the old visible checkbox is not present:

```tsx
it("shows only rentable inventory without exposing an out-of-stock catalog toggle", async () => {
  render(<CatalogPage onNavigate={vi.fn()} />)

  await screen.findByText("Dispatch Master")

  expect(listPedals).toHaveBeenCalledWith({
    type: undefined,
    toneTag: undefined,
    q: "",
    availableOnly: true,
  })
  expect(screen.queryByLabelText("仅看有库存")).not.toBeInTheDocument()
})
```

- [ ] **Step 2: Run the focused frontend test to verify it fails**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because the available-only checkbox is still visible.

- [ ] **Step 3: Remove mutable available-only UI from `CatalogPage`**

In `CatalogPage.tsx`, remove the `availableOnly` state and checkbox label section. Build filters with `availableOnly: true`:

```tsx
const filters = React.useMemo<PedalFilters>(
  () => ({
    type: selectedType,
    toneTag: selectedToneTag,
    q: query.trim(),
    availableOnly: true,
  }),
  [query, selectedToneTag, selectedType]
)
```

Keep all other search/type/tone filters unchanged.

- [ ] **Step 4: Run focused frontend tests**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx src/App.test.tsx
```

Expected: PASS. If an app-level test assumes the checkbox exists, update it to assert `availableOnly: true` instead of visible toggle behavior.

- [ ] **Step 5: Commit task 1**

Stage only frontend files touched in this task:

```bash
git add src/features/pedals/CatalogPage.tsx src/features/pedals/components.test.tsx src/App.test.tsx
git commit -m "fix: keep catalog scoped to rentable inventory"
```

## Task 2: Show Detail Availability Copy

**Files:**
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/components.test.tsx`
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox/src/features/pedals/PedalDetailPage.tsx`

- [ ] **Step 1: Write the failing detail test**

Add an out-of-stock fixture near `dispatchMaster`:

```tsx
const outOfStockDispatchMaster: Pedal = {
  ...dispatchMaster,
  stockCount: 0,
}
```

Add a test:

```tsx
it("keeps out-of-stock pedal details visible with unavailable copy", async () => {
  vi.mocked(getPedal).mockResolvedValue(outOfStockDispatchMaster)

  render(<PedalDetailPage id={1} onNavigate={vi.fn()} />)

  expect(await screen.findByRole("heading", { name: "Dispatch Master" })).toBeInTheDocument()
  expect(getPedal).toHaveBeenCalledWith(1)
  expect(screen.getByText("暂无库存")).toBeInTheDocument()
})
```

- [ ] **Step 2: Run the focused frontend test to verify it fails**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because detail currently renders raw stock count `0`, not `暂无库存`.

- [ ] **Step 3: Render availability text in detail stats**

In `PedalDetailPage.tsx`, replace the detail stock `<dd>` content with:

```tsx
{state.pedal.stockCount > 0
  ? t("card.available", { count: state.pedal.stockCount })
  : t("card.outOfStock")}
```

This reuses existing i18n keys already used by cards.

- [ ] **Step 4: Run focused frontend tests**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx src/App.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit task 2**

```bash
git add src/features/pedals/PedalDetailPage.tsx src/features/pedals/components.test.tsx
git commit -m "fix: show detail stock availability"
```

## Task 3: Pin Backend Detail Availability Contract

**Files:**
- Modify: `/Users/yangdanping/Desktop/personal_project/tonebox_server/src/features/pedals/pedals.routes.test.ts`

- [ ] **Step 1: Write the failing-or-contract backend route test**

Add a route test after `returns a pedal by id`:

```ts
it("returns active pedal detail even when stock is zero", async () => {
  const outOfStockPedal = { ...pedal, stockCount: 0 }
  const repository = createRepository({
    getPedalById: vi.fn().mockResolvedValue(outOfStockPedal),
  })
  const app = createApp({ pedalsRepository: repository })

  const res = await app.request("/pedals/1")

  expect(res.status).toBe(200)
  expect(repository.getPedalById).toHaveBeenCalledWith(1)
  await expect(res.json()).resolves.toEqual({ data: outOfStockPedal })
})
```

This test may pass immediately because the route already delegates to `getPedalById`; it is still valuable as a contract test.

- [ ] **Step 2: Run the focused backend test**

Run from `/Users/yangdanping/Desktop/personal_project/tonebox_server`:

```bash
pnpm test src/features/pedals/pedals.routes.test.ts
```

Expected: PASS after the contract test is added.

- [ ] **Step 3: Commit task 3 in backend repo**

```bash
git add src/features/pedals/pedals.routes.test.ts
git commit -m "test: pin pedal detail stock contract"
```

## Task 4: Final Verification

**Files:**
- No code changes expected.

- [ ] **Step 1: Run frontend checks**

Run from `/Users/yangdanping/Desktop/personal_project/tonebox`:

```bash
pnpm test
pnpm lint
pnpm build
```

Expected: all pass.

- [ ] **Step 2: Run backend checks**

Run from `/Users/yangdanping/Desktop/personal_project/tonebox_server`:

```bash
pnpm test
pnpm build
```

Expected: all pass.

- [ ] **Step 3: Verify runtime endpoints**

If the existing screen sessions are running, verify:

```bash
curl -sS http://127.0.0.1:3001/health
curl -sS "http://127.0.0.1:3001/pedals?availableOnly=true"
curl -sS http://localhost:5174/
```

Expected:

- Health returns `{"ok":true,"service":"tonebox_server"}`.
- Pedals response contains only active pedals with positive `stockCount`.
- Frontend HTML is reachable.

- [ ] **Step 4: Report remaining work**

Summarize:

- Frontend files changed.
- Backend files changed.
- Commands run and results.
- Any uncommitted files intentionally left alone, especially pre-existing handoff/frontend work and `.vscode/`.
