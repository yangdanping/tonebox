# ToneBox Catalog Sidebar Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the catalog below the hero into a responsive desktop sidebar plus results layout, with compact collapsible filters above the list on mobile and no more than three cards per row.

**Architecture:** Keep all behavior in the existing `CatalogPage` because search, URL state, filter queries, and result rendering already share one cohesive page boundary. Add local disclosure state for mobile filters, group search and filter controls in a semantic `aside`, and place every request state in a flexible results region. Use explicit Tailwind breakpoints and a `96rem` container rather than an auto-fitting grid so the three-card maximum is guaranteed.

**Tech Stack:** React 19, TypeScript 6, Tailwind CSS 4, TanStack Query 5, Vitest 4, Testing Library, Vite 8

## Global Constraints

- Do not add dependencies or change the catalog API.
- Keep search and filter selection synchronized with the existing URL parameters.
- Keep `PedalCard`, product-media behavior, hero imagery, and card content unchanged.
- Use a fixed desktop control column of `16rem` and a flexible `minmax(0, 1fr)` results column.
- Use a shared `96rem` maximum width for the catalog content and hero header.
- Keep filters collapsed by default below the desktop breakpoint.
- Expose mobile filter state with `aria-expanded` and `aria-controls`.
- Preserve separate semantic type and tone `fieldset` groups with visible legends.
- Use one result column by default, two from `sm`, and three only from `2xl`; never render a fourth column.
- Loading, error, empty, and populated states must all remain inside the results region.
- Preserve the existing Tailwind 4px-based spacing scale and 44px minimum filter targets.

---

## File Structure

- Modify `src/features/pedals/CatalogPage.tsx`: own mobile disclosure state, semantic control/results regions, wider container, sticky desktop sidebar, and explicit responsive result grid.
- Modify `src/features/pedals/components.test.tsx`: specify disclosure accessibility, active-filter count, semantic region ownership, width, sticky behavior, and the one/two/three-column limit.
- No new component is warranted: the layout and disclosure are used once and depend directly on page-local URL/filter state.

### Task 1: Add the accessible mobile filter disclosure

**Files:**

- Modify: `src/features/pedals/CatalogPage.tsx:1-266`
- Test: `src/features/pedals/components.test.tsx`

**Interfaces:**

- Consumes: existing `selectedType`, `selectedToneTag`, `FilterButton`, `updateUrlState`, and `t("catalog.filters")`.
- Produces: local `filtersExpanded: boolean`, `activeFilterCount: number`, trigger `aria-controls="catalog-filter-groups"`, and `data-testid="catalog-filter-groups"`.

- [ ] **Step 1: Write a failing disclosure test**

Add this test after the existing named-search test in `src/features/pedals/components.test.tsx`:

```tsx
  it("keeps mobile filters collapsed until requested and exposes active filters", async () => {
    window.history.replaceState(
      null,
      "",
      "/?type=delay&tone=wash"
    )

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const trigger = screen.getByRole("button", { name: /筛选/ })
    const groups = screen.getByTestId("catalog-filter-groups")

    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(trigger).toHaveAttribute(
      "aria-controls",
      "catalog-filter-groups"
    )
    expect(within(trigger).getByText("2")).toBeInTheDocument()
    expect(groups).toHaveClass("hidden", "lg:grid")

    fireEvent.click(trigger)

    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(groups).toHaveClass("grid")
    expect(groups).not.toHaveClass("hidden")

    await screen.findByRole("link", { name: "Dispatch Master" })
  })
```

- [ ] **Step 2: Run the focused test and verify the missing disclosure fails**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because there is no button named “筛选” with `aria-expanded`, and `catalog-filter-groups` does not exist.

- [ ] **Step 3: Add disclosure state and the chevron icon**

Update the Lucide import in `src/features/pedals/CatalogPage.tsx`:

```tsx
import {
  AlertCircle,
  Boxes,
  ChevronDown,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react"
```

Add this state immediately after the existing `urlState` state:

```tsx
  const [filtersExpanded, setFiltersExpanded] = React.useState(false)
```

Add this derived value after `selectedToneTag` and `selectedType` are read:

```tsx
  const activeFilterCount =
    Number(selectedType !== undefined) + Number(selectedToneTag !== undefined)
```

- [ ] **Step 4: Replace the existing filter section with the responsive disclosure**

Replace the filter `<section className="grid gap-3">` that currently begins with the `SlidersHorizontal` heading and ends after the tone `fieldset` with:

```tsx
        <section className="grid gap-3">
          <div className="hidden items-center gap-2 text-sm font-medium lg:flex">
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            {t("catalog.filters")}
          </div>
          <Button
            aria-controls="catalog-filter-groups"
            aria-expanded={filtersExpanded}
            className="min-h-11 w-full justify-between lg:hidden"
            onClick={() => setFiltersExpanded((expanded) => !expanded)}
            type="button"
            variant="outline"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {t("catalog.filters")}
              {activeFilterCount > 0 ? (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  {activeFilterCount}
                </span>
              ) : null}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 transition-transform duration-150 motion-reduce:transition-none",
                filtersExpanded && "rotate-180"
              )}
            />
          </Button>
          <div
            className={cn(
              "gap-5",
              filtersExpanded ? "grid" : "hidden",
              "lg:grid"
            )}
            data-testid="catalog-filter-groups"
            id="catalog-filter-groups"
          >
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">
                {t("catalog.typeFilters")}
              </legend>
              <div className="flex flex-wrap gap-2">
                <FilterButton
                  active={selectedType === undefined}
                  onClick={() => updateUrlState({ selectedType: undefined })}
                >
                  {t("catalog.allTypes")}
                </FilterButton>
                {pedalTypes.map((type) => (
                  <FilterButton
                    active={selectedType === type.slug}
                    key={type.id}
                    onClick={() => updateUrlState({ selectedType: type.slug })}
                    pedalType={type.slug}
                  >
                    {getPedalTypeLabel(type, t)}
                  </FilterButton>
                ))}
              </div>
            </fieldset>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">
                {t("catalog.toneFilters")}
              </legend>
              <div className="flex flex-wrap gap-2">
                <FilterButton
                  active={selectedToneTag === undefined}
                  onClick={() =>
                    updateUrlState({ selectedToneTag: undefined })
                  }
                >
                  {t("catalog.allTones")}
                </FilterButton>
                {toneTags.map((tag) => (
                  <FilterButton
                    active={selectedToneTag === tag.slug}
                    key={tag.id}
                    onClick={() =>
                      updateUrlState({ selectedToneTag: tag.slug })
                    }
                  >
                    {getToneTagLabel(tag, t)}
                  </FilterButton>
                ))}
              </div>
            </fieldset>
          </div>
        </section>
```

- [ ] **Step 5: Run the focused component test**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: PASS, including the new collapsed/expanded disclosure assertions and all existing URL-filter tests.

- [ ] **Step 6: Commit the disclosure behavior**

```bash
git add src/features/pedals/CatalogPage.tsx src/features/pedals/components.test.tsx
git commit -m "feat(catalog): add mobile filter disclosure"
```

### Task 2: Build the responsive sidebar and bounded result grid

**Files:**

- Modify: `src/features/pedals/CatalogPage.tsx:178-348`
- Test: `src/features/pedals/components.test.tsx`

**Interfaces:**

- Consumes: the Task 1 search and filter sections, and existing error/loading/empty/populated result branches.
- Produces: `data-testid="catalog-controls"`, `data-testid="catalog-results"`, `data-testid="catalog-grid"`, a `96rem` page width, a sticky `16rem` desktop sidebar, and explicit result columns.

- [ ] **Step 1: Write a failing structural layout test**

Add this test after the Task 1 disclosure test:

```tsx
  it("places controls beside a bounded one-to-three-column result grid", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const modelLink = await screen.findByRole("link", {
      name: "Dispatch Master",
    })
    const content = screen.getByTestId("catalog-content")
    const controls = screen.getByTestId("catalog-controls")
    const results = screen.getByTestId("catalog-results")
    const grid = screen.getByTestId("catalog-grid")
    const search = screen.getByRole("searchbox", {
      name: "搜索音色或型号",
    })
    const card = modelLink.closest("article")
    const heroHeaderInner = screen.getByRole("banner").firstElementChild

    expect(content).toHaveClass(
      "max-w-[96rem]",
      "lg:grid-cols-[16rem_minmax(0,1fr)]",
      "lg:gap-8"
    )
    expect(controls).toHaveClass("lg:sticky", "lg:top-6")
    expect(controls).toContainElement(search)
    expect(results).toContainElement(card)
    expect(results).toHaveClass("min-w-0")
    expect(grid).toHaveClass(
      "grid",
      "sm:grid-cols-2",
      "2xl:grid-cols-3"
    )
    expect(grid).not.toHaveClass("xl:grid-cols-3", "grid-cols-4")
    expect(heroHeaderInner).toHaveClass("max-w-[96rem]")
  })
```

- [ ] **Step 2: Run the focused test and verify the old vertical layout fails**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: FAIL because the control/results test IDs and responsive page-grid classes do not exist.

- [ ] **Step 3: Widen the hero header and convert catalog content to the page grid**

In the hero header, replace:

```tsx
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
```

with:

```tsx
          <div className="mx-auto flex w-full max-w-[96rem] flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
```

Replace the opening catalog-content wrapper and the separate search/filter placement:

```tsx
      <div
        className="mx-auto flex w-full max-w-7xl flex-col gap-7 px-4 py-7 sm:px-6 lg:px-8"
        data-testid="catalog-content"
      >
```

with:

```tsx
      <div
        className="mx-auto grid w-full max-w-[96rem] gap-7 px-4 py-7 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-8 lg:px-8"
        data-testid="catalog-content"
      >
        <aside
          className="grid gap-5 lg:sticky lg:top-6 lg:self-start"
          data-testid="catalog-controls"
        >
```

Keep the complete existing search section followed by the complete Task 1 filter section inside the `aside`, then close it and open the results region immediately before the existing `{error ? (` branch:

```tsx
        </aside>

        <div
          className="grid min-w-0 content-start gap-5"
          data-testid="catalog-results"
        >
```

Close the results region immediately after the populated-results conditional and before the outer catalog-content `</div>`:

```tsx
        </div>
      </div>
```

- [ ] **Step 4: Bound loading and populated grids to three columns**

Replace both occurrences of:

```tsx
className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
```

with:

```tsx
className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3"
```

Add `data-testid="catalog-grid"` only to the populated results section:

```tsx
          <section
            className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3"
            data-testid="catalog-grid"
          >
```

- [ ] **Step 5: Run focused tests and verify the layout contract**

Run:

```bash
pnpm test src/features/pedals/components.test.tsx
```

Expected: PASS with the search and filters in `catalog-controls`, cards in `catalog-results`, the wider aligned containers, the sticky sidebar, and no grid class above three columns.

- [ ] **Step 6: Run the complete automated verification**

Run:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
git diff --check
```

Expected: all Vitest files pass; ESLint, TypeScript, and Vite exit with code 0; `git diff --check` prints no errors.

- [ ] **Step 7: Verify responsive behavior in the browser**

Use the existing Vite server at `http://127.0.0.1:5173/`, or start it with:

```bash
pnpm dev --host 127.0.0.1
```

Inspect these viewport widths:

- `320px`: search is visible, filters are collapsed by default, expanding them causes no horizontal overflow, and results use one column.
- `768px`: controls remain above results and cards use at most two columns.
- `1280px`: the sticky left control column and right results column are present, and results use two columns.
- `1536px`: the right results region uses exactly three columns when at least three pedals are available.
- `1920px`: the container stops growing at `96rem` and the result grid still uses exactly three columns.

Also scroll a long catalog at desktop width and confirm the control column remains usable without obscuring the hero or leaving the content region.

- [ ] **Step 8: Commit the responsive layout**

```bash
git add src/features/pedals/CatalogPage.tsx src/features/pedals/components.test.tsx
git commit -m "feat(catalog): add responsive filter sidebar"
```
