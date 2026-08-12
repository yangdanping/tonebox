# Admin Unit Inventory Read-only Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give authenticated admins a discoverable, read-only view of every physical pedal unit grouped by model without exposing internal unit fields to customers.

**Architecture:** Add a focused backend `inventory` feature with an admin-only Hono route and PostgreSQL repository, then add a matching React/TanStack Query feature at `/admin/inventory`. Reuse the existing auth middleware, response envelope, light router, and visual language; do not add schema, write operations, or another inventory authority.

**Tech Stack:** PostgreSQL, Node.js, TypeScript, Hono, `pg`, Vitest, React 19, TanStack Query v5, Vite 8, Testing Library, Tailwind CSS.

## Global Constraints

- `pedal_units` remains the only inventory quantity authority.
- Do not create or edit any migration; the read-only feature requires no schema change.
- Customer catalog and order API responses must not contain unit IDs, asset tags, serial numbers, or inventory groups.
- Preserve PostgreSQL bigint IDs as strings across SQL, JSON, URLs, types, and query keys.
- Keep asset tag and serial number display casing unchanged; existing `lower(...)` indexes remain the case-insensitive uniqueness authority.
- Do not implement add/edit/status mutations, pagination, search, filters, audit tables, repair orders, locations, warehouses, media, payments, refunds, or visual redesign.
- Use exact `CODEX_ADMIN_INVENTORY_*_20260812` names for database fixtures and prove zero residual rows after tests and browser acceptance.
- Do not restart, overwrite, or stop user processes on ports 5173 and 3001; any acceptance services must use isolated ports and only those owned by this task may be stopped.
- Preserve and do not commit `.agents/`, `.superpowers/`, and `.vscode/`.
- Frontend and backend are separate Git repositories and must have separate commits.

---

### Task 1: Define and query the admin inventory model

**Files:**

- Create: `../tonebox_server/src/features/inventory/inventory.types.ts`
- Create: `../tonebox_server/src/features/inventory/inventory.repo.ts`
- Create: `../tonebox_server/src/features/inventory/inventory.repo.integration.test.ts`
- Modify: `../tonebox_server/package.json`

**Interfaces:**

- Produces: `PedalUnitStatus`, `PedalUnitInventoryItem`, `PedalInventoryGroup`, `InventoryRepository.listPedalUnits(): Promise<PedalInventoryGroup[]>`, and `createPostgresInventoryRepository(db?: Pool)`.
- Consumes: existing `pedals` and `pedal_units` tables; no migrations.

- [ ] **Step 1: Write the PostgreSQL integration test before the repository exists**

Create a fixture with exact brand/model/slug/tags, one inactive model, and three units:

```ts
const fixture = {
  brand: 'CODEX Admin Inventory 20260812',
  model: 'Readonly Model 20260812',
  slug: 'codex-admin-inventory-readonly-20260812',
  assetTags: [
    'CODEX_ADMIN_INVENTORY_A_20260812',
    'CODEX_ADMIN_INVENTORY_B_20260812',
    'CODEX_ADMIN_INVENTORY_C_20260812',
  ],
}
```

Insert units in deliberately non-display order with `available`, `maintenance`, and `retired` states; use one non-null serial and two null serials. Expect `listPedalUnits()` to include the inactive model, return bigint IDs as strings and ISO timestamps, preserve null serials, and order units by `lower(asset_tag), id`.

- [ ] **Step 2: Run the integration test and record RED**

Run:

```bash
RUN_DB_INTEGRATION=true pnpm vitest run src/features/inventory/inventory.repo.integration.test.ts
```

Expected: FAIL because `inventory.repo.ts` does not yet provide the repository contract.

- [ ] **Step 3: Implement the minimal types and repository**

Define:

```ts
export type PedalUnitStatus = 'available' | 'maintenance' | 'retired'

export type PedalUnitInventoryItem = {
  id: string
  assetTag: string
  serialNumber: string | null
  status: PedalUnitStatus
  createdAt: string
  updatedAt: string
}

export type PedalInventoryGroup = {
  pedalId: string
  brand: string
  model: string
  isActive: boolean
  units: PedalUnitInventoryItem[]
}
```

Query `pedal_units pu join pedals p`, cast IDs to text, sort groups by `lower(p.brand), lower(p.model), p.id`, and sort units by `lower(pu.asset_tag), pu.id`. Fold consecutive SQL rows into groups and convert timestamp values with the existing ISO conversion pattern.

- [ ] **Step 4: Run the focused integration test and record GREEN**

Run the same focused command. Expected: 1 file passes and the test's `finally` cleanup removes the fixture model (units cascade).

- [ ] **Step 5: Add the new file to `test:integration` and verify all PostgreSQL tests**

Append `src/features/inventory/inventory.repo.integration.test.ts` to the explicit integration script, then run:

```bash
pnpm test:integration
```

Expected: 4 files and 21 tests pass before route tests are added.

### Task 2: Protect and expose the read-only admin API

**Files:**

- Create: `../tonebox_server/src/features/inventory/inventory.routes.ts`
- Create: `../tonebox_server/src/features/inventory/inventory.routes.test.ts`
- Modify: `../tonebox_server/src/app.ts`

**Interfaces:**

- Produces: `GET /admin/pedal-units -> { data: PedalInventoryGroup[] }`.
- Consumes: `AuthRepository`, `requireUser`, `requireRole('admin')`, `InventoryRepository`, and injected `now`.

- [ ] **Step 1: Write the unauthenticated route RED test**

Using `createApp()` and no cookie, expect `/admin/pedal-units` to return 401 `UNAUTHENTICATED`. Run the file and confirm the current 404 response fails the assertion.

- [ ] **Step 2: Add the route factory and app dependency**

Define:

```ts
export function createInventoryRoutes({
  authRepository,
  inventoryRepository,
  now,
}: CreateInventoryRoutesOptions) {
  const routes = new Hono<AuthEnv>()
  return routes.get(
    '/admin/pedal-units',
    requireUser({ repository: authRepository, now }),
    requireRole('admin'),
    async (c) => c.json(
      ApiResponse.success(await inventoryRepository.listPedalUnits()),
      200
    )
  )
}
```

Add an optional injected `inventoryRepository` to `AppDependencies`, default it with `createPostgresInventoryRepository()`, and mount the route.

- [ ] **Step 3: Verify unauthenticated GREEN, then write customer/admin RED tests**

Use the same raw session-cookie pattern as orders route tests. A customer session must return 403 without calling `listPedalUnits`; an admin session must return 200 with the exact grouped response and call the repository once.

- [ ] **Step 4: Make route tests GREEN and run backend fast tests**

Run:

```bash
pnpm vitest run src/features/inventory/inventory.routes.test.ts
pnpm test
pnpm build
git diff --check
```

Expected: all commands exit 0; fast test totals increase from 121 to the new exact count and integration tests remain skipped in the fast suite.

- [ ] **Step 5: Commit the backend slice**

Stage only backend inventory files, `src/app.ts`, and `package.json`, then commit:

```bash
git commit -m "feat(inventory): expose admin unit list"
```

### Task 3: Add frontend API, query, route, navigation, and page

**Files:**

- Create: `src/features/inventory/inventory.types.ts`
- Create: `src/features/inventory/api.ts`
- Create: `src/features/inventory/api.test.ts`
- Create: `src/features/inventory/queries.ts`
- Create: `src/features/inventory/queries.test.ts`
- Create: `src/features/inventory/AdminInventoryPage.tsx`
- Create: `src/features/inventory/AdminInventoryPage.test.tsx`
- Modify: `src/app-routes.ts`
- Modify: `src/app-routes.test.ts`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `src/features/auth/AuthNavigation.tsx`
- Modify: `src/features/auth/auth-components.test.tsx`
- Modify: `src/i18n/translation.ts`

**Interfaces:**

- Produces: `listPedalUnits(options?)`, `inventoryKeys`, `adminInventoryQueryOptions()`, route name `admin-inventory`, and `AdminInventoryPage`.
- Consumes: `GET /admin/pedal-units`, `requestData`, `queryOptions`, `ProtectedRoute role="admin"`, existing account navigation, `Button`, and i18n.

- [ ] **Step 1: Write API and query RED tests**

Expect `listPedalUnits({ baseUrl, fetcher, signal })` to make a credentialed GET to `/admin/pedal-units` and return typed groups. Expect `adminInventoryQueryOptions()` to use `['admin-inventory', 'list']`, pass TanStack's `AbortSignal`, and use the existing 10-second read stale time.

- [ ] **Step 2: Implement minimal types, API, and query options; verify GREEN**

Mirror backend types without importing across repositories. Use `requestData<PedalInventoryGroup[]>('/admin/pedal-units', options)` and a pure query function. Run the two focused test files.

- [ ] **Step 3: Write route and protection RED tests**

Add `/admin/inventory -> { name: 'admin-inventory' }` to route expectations. In `App.test.tsx`, mock the inventory API and assert: unauthenticated users redirect to `/login?returnTo=/admin/inventory`, customers see the forbidden placeholder, and admins see the inventory page heading. Confirm the tests fail before wiring the route.

- [ ] **Step 4: Wire route and role guard; verify GREEN**

Add the route union/parser branch and render `AdminInventoryPage` inside `ProtectedRoute role="admin"`. Update the inventory API mock in `App.test.tsx` and run route/app tests.

- [ ] **Step 5: Write page RED tests**

Cover separately:

- loading skeleton with an accessible status label;
- retryable error state;
- empty state;
- a model group showing inactive state, all three localized unit statuses, asset tag, recorded serial, and “not recorded” serial fallback;
- English labels via `?lang=en-US`.

- [ ] **Step 6: Implement the responsive read-only page; verify GREEN**

Use the admin orders page shell. Render one bordered section per group and one responsive definition-list card per unit. Use `break-all` for tags/serials and avoid fixed-width tables. Do not add action controls.

- [ ] **Step 7: Write navigation/cache RED tests, then implement**

For admin users, expect both `/admin/orders` and `/admin/inventory` links. For customer users, expect no inventory link. After logout, the query-client predicate must remove `admin-inventory` alongside order caches. Implement only these changes and rerun auth component tests.

- [ ] **Step 8: Add Chinese and English copy and run frontend regression**

Add route, navigation, title, description, loading/error/empty, model activity, unit count, fields, serial fallback, and three status translations. Run:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
git diff --check
```

- [ ] **Step 9: Commit the frontend feature**

Stage only frontend feature/app/auth/i18n files and commit:

```bash
git commit -m "feat(inventory): add admin unit catalog"
```

### Task 4: Real browser acceptance, review, documentation, and archive

**Files:**

- Modify: `README.md`
- Modify: `docs/project-status.md`
- Modify: `docs/architecture.md`
- Modify: `docs/decisions.md`
- Modify: `docs/case-studies/dual-role-rental-agent-workflow.md`
- Modify: `HANDOFF.md`
- Modify: `../tonebox_server/README.md`
- Delete after stable conclusions are merged: `docs/superpowers/specs/2026-08-12-admin-unit-inventory-readonly-design.md`
- Delete after stable conclusions are merged: `docs/superpowers/plans/2026-08-12-admin-unit-inventory-readonly.md`

**Interfaces:**

- Produces: current documentation, fresh verification evidence, clean main branches/worktrees/processes/database, and Git-only archive of the completed spec/plan.

- [ ] **Step 1: Create exact browser fixture only if seeded data cannot prove all display states**

Prefer the existing 21 units for the normal admin path. If all three statuses must be visible in one browser page, create only `CODEX_ADMIN_INVENTORY_BROWSER_*_20260812`, record every created ID, and clean it in a `finally` path.

- [ ] **Step 2: Start isolated services**

Choose free loopback ports after `lsof` checks. Start backend with explicit isolated `HOST`, `PORT`, and exact CORS origin without changing committed or ignored env files; start Vite with a matching `VITE_API_BASE_URL`. Record PIDs and stop only these PIDs after acceptance.

- [ ] **Step 3: Run real browser acceptance in an isolated context**

Verify development admin login lands on `/admin/orders`, navigation reaches `/admin/inventory`, grouped seeded units render with internal fields, customer context cannot reach the page, 390×844 has `scrollWidth === innerWidth`, and console has no warning/error. Do not claim date or light-mode coverage.

- [ ] **Step 4: Clean and prove temporary data/process state**

Stop only task-owned services. Query exact fixture prefixes across `pedals` and `pedal_units` and require zero rows. Query user original session count and confirm it was not reduced. Re-run `lsof` to prove 5173/3001 still belong to the original processes.

- [ ] **Step 5: Run an independent code review**

Review all diffs against the design with special attention to auth ordering, customer privacy, bigint mapping, timestamp mapping, query cancellation, narrow-screen overflow, test isolation, and migration absence. Fix every Critical/Important finding with RED→GREEN where behavior changes.

- [ ] **Step 6: Run fresh final verification**

Frontend:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
```

Backend:

```bash
pnpm test
pnpm test:integration
pnpm build
pnpm audit --prod
```

Both repositories:

```bash
git diff --check
git status --short --branch
git branch --format='%(refname:short)'
git worktree list --porcelain
```

- [ ] **Step 7: Update stable documentation and archive execution files**

Correct the stale CORS restart claim, add the admin read-only inventory path/API/current test numbers/browser evidence, state that no migration was needed, preserve the customer boundary, and record the over-design conclusion. Commit frontend and backend documentation separately, then delete the completed spec/plan in a frontend archival commit so they remain recoverable in history.

- [ ] **Step 8: Final state audit**

Require both repositories on `main`, one worktree each, no temporary branches, no task-owned processes, zero exact temporary rows, and only the three pre-existing frontend tool directories untracked.
