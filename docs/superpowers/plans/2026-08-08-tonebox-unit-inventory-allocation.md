# ToneBox Unit Inventory and Allocation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace model-level stock authority with physical pedal units and atomically allocate one non-conflicting unit when an admin confirms an order.

**Architecture:** `pedal_units` is the only final inventory authority and `order_item_allocations` records the admin allocation fact. Confirmation keeps the existing order state machine but locks order, model, then a deterministic unit in one PostgreSQL transaction; customer queries omit unit joins while admin responses include the allocation.

**Tech Stack:** PostgreSQL 18, Node.js, TypeScript, Hono, `pg`, Zod, Vitest, React 19, TanStack Query, Vite 8, Testing Library.

## Global Constraints

- Do not modify already-applied migrations 001–003.
- Do not apply the destructive stock-column cutover to the user database while the old backend code is still active.
- `pending` orders do not reserve or allocate inventory.
- Final inventory authority is `pedal_units`; `pedals.stock_count` is compatibility-only during the 004→005 cutover and is absent afterward.
- Customer HTTP responses must not contain unit IDs, asset tags, or manufacturer serial numbers.
- Keep scope out of payments, carriers, maintenance workflows, multi-warehouse storage, item-photo management, and visual redesign.
- Use exact `CODEX_UNIT_*_20260808` names for temporary database records and prove cleanup by zero-count queries.
- Preserve the original checkout's untracked `.agents/`, `.superpowers/`, and `.vscode/` directories.
- Frontend and backend commits remain in their own repositories.

---

### Task 1: Prove and migrate the inventory authority

**Files:**

- Create: `../tonebox_server/src/db/migrations/004_unit_inventory_and_allocations.sql`
- Create: `../tonebox_server/src/db/migrations/005_remove_legacy_stock_count.sql`
- Modify: `../tonebox_server/src/features/pedals/pedals.repo.integration.test.ts`
- Modify: `../tonebox_server/src/features/pedals/pedals.repo.ts`
- Modify: `../tonebox_server/src/db/seed.ts`

**Interfaces:**

- Produces: `pedal_units`, `order_item_allocations`, derived `Pedal.stockCount`, and deterministic development asset tags.
- Consumed by: order confirmation in Task 2 and unchanged frontend catalog types.

- [ ] **Step 1: Create the isolated PostgreSQL database at schema 003**

Create `tonebox_codex_unit_20260808` only after querying that no database with that exact name exists. Point `DATABASE_URL` at it, run the current migration runner before 004/005 exist, then run the development seed. Assert:

```sql
select version from schema_migrations order by version;
-- 001_initial.sql, 002_drop_unused_catalog_search_index.sql,
-- 003_authentic_product_media.sql

select count(*) from pedals;
-- 9
```

- [ ] **Step 2: Write the failing schema integration test**

Add a test that expresses the required schema without trying to use it yet:

```ts
const result = await pool.query<{ relation: string | null }>(
  `select to_regclass('public.pedal_units')::text as relation`
)
expect(result.rows[0]?.relation).toBe("pedal_units")
```

The first run must fail with `null` because `pedal_units` does not exist.

- [ ] **Step 3: Run the red test against schema 003**

Run:

```bash
RUN_DB_INTEGRATION=true pnpm vitest run src/features/pedals/pedals.repo.integration.test.ts
```

Expected: FAIL because the expected `pedal_units` relation is `null`.

- [ ] **Step 4: Add migration 004**

Create `pedal_units` with identity PK, `pedal_id` FK, nonblank `asset_tag`, optional nonblank `serial_number`, status check, timestamps, case-insensitive unique indexes, and `(pedal_id, status, id)` lookup index. Create `order_item_allocations` with identity PK, unique `order_item_id`, unit FK with `ON DELETE RESTRICT`, admin FK, and `allocated_at`; index `pedal_unit_id` and `allocated_by_user_id`.

Before backfill, guard against unknown active fulfillment:

```sql
do $$
begin
  if exists (
    select 1 from orders
    where status in ('confirmed', 'packing', 'shipped', 'delivered')
  ) then
    raise exception 'Cannot migrate active orders without physical unit mapping';
  end if;
end;
$$;
```

Backfill one row per existing `stock_count` with tags formatted as `TB-P000001-U001`. Add the `set_updated_at` trigger. Add a temporary statement-level-compatible trigger function that recalculates `pedals.stock_count` from `available` units after unit insert/delete/status or model changes so old code remains operational during cutover.

- [ ] **Step 5: Add migration 005**

Drop the compatibility trigger and function, then:

```sql
alter table pedals drop column stock_count;
```

Do not retain any trigger or other writable count cache.

- [ ] **Step 6: Apply the migrations and verify the schema test green**

Run `pnpm db:migrate` against `tonebox_codex_unit_20260808`, rerun the focused schema integration test, and confirm 004 and 005 were recorded. Query `information_schema.columns` and require `pedals.stock_count` to be absent.

- [ ] **Step 7: Write the failing derived-catalog test**

After applying 004/005, add a test that creates `CODEX_UNIT_CATALOG_MODEL_20260808` and two units, then expects catalog stock to follow unit status:

```ts
const pedal = await repository.getPedalById(unitCatalogPedalId)

expect(pedal?.stockCount).toBe(2)
await pool.query(
  `update pedal_units set status = 'maintenance' where asset_tag = $1`,
  ["CODEX_UNIT_CATALOG_002_20260808"]
)
await expect(
  repository.getPedalById(unitCatalogPedalId)
).resolves.toMatchObject({
  stockCount: 1,
})
```

Use explicit setup/cleanup for the model and unit tags. Run it and confirm failure because the repository still selects the removed `pedals.stock_count` column.

- [ ] **Step 8: Update catalog SQL and seed**

In `pedals.repo.ts`, select:

```sql
(
  select count(*)::text
  from pedal_units pu
  where pu.pedal_id = p.id and pu.status = 'available'
) as stock_count
```

For `availableOnly`, use an `exists` subquery against `pedal_units`. In `seed.ts`, rename fixture `stockCount` to `unitCount`, remove the column from pedal upsert, and idempotently insert each expected deterministic unit with `ON CONFLICT (asset_tag) DO NOTHING`. Never reactivate maintenance/retired units or delete extra operator-created units.

- [ ] **Step 9: Verify catalog green**

Rerun the focused integration test, then query:

```sql
select count(*) from pedal_units;
-- 21 seeded units before test fixtures

select count(*)
from information_schema.columns
where table_schema = 'public'
  and table_name = 'pedals'
  and column_name = 'stock_count';
-- 0
```

- [ ] **Step 10: Verify and commit the backend schema slice**

Run:

```bash
pnpm test
RUN_DB_INTEGRATION=true pnpm vitest run src/features/pedals/pedals.repo.integration.test.ts
pnpm build
git diff --check
```

Commit only backend files:

```bash
git add src/db/migrations/004_unit_inventory_and_allocations.sql \
  src/db/migrations/005_remove_legacy_stock_count.sql \
  src/db/seed.ts \
  src/features/pedals/pedals.repo.ts \
  src/features/pedals/pedals.repo.integration.test.ts
git commit -m "feat(inventory): model physical pedal units"
```

---

### Task 2: Allocate a unit in the confirmation transaction

**Files:**

- Modify: `../tonebox_server/src/features/orders/orders.types.ts`
- Modify: `../tonebox_server/src/features/orders/orders.repo.ts`
- Modify: `../tonebox_server/src/features/orders/orders.repo.integration.test.ts`

**Interfaces:**

- Produces: `AllocatedPedalUnit`, `OrderAccessScope`, explicit customer/admin detail shapes, and transactional allocation.
- Consumes: `pedal_units` and `order_item_allocations` from Task 1.

- [ ] **Step 1: Replace stock fixtures with unit fixtures**

Update integration setup so every test model is inserted without `stock_count`, then insert units such as:

```sql
insert into pedal_units (pedal_id, asset_tag, serial_number, status)
values ($1, 'CODEX_UNIT_AVAILABLE_001_20260808', 'SERIAL-CODEX-001-20260808', 'available')
```

Delete orders first, then test models; unit rows cascade from model deletion after allocation rows have cascaded with orders.

- [ ] **Step 2: Write failing PostgreSQL allocation tests**

Add separate tests proving:

1. confirmation returns and stores the selected asset tag and admin actor;
2. two concurrent overlapping confirmations for one unit yield one success, one `INSUFFICIENT_AVAILABILITY`, one allocation, and one confirmation event;
3. two non-overlapping orders both confirm and reuse the same unit ID;
4. changing the only unit to `maintenance` between request and confirmation yields a conflict and leaves the order pending with zero allocations;
5. an invalid transition leaves allocation and event counts unchanged.

The first run must fail because the repository still sums model stock and does not write allocations.

- [ ] **Step 3: Run focused red tests**

Run:

```bash
RUN_DB_INTEGRATION=true pnpm vitest run src/features/orders/orders.repo.integration.test.ts
```

Expected: failures on missing `allocatedUnit`, allocation row counts, and unit reuse semantics.

- [ ] **Step 4: Add explicit access and allocation types**

Add:

```ts
export type AllocatedPedalUnit = {
  assetTag: string
  serialNumber: string | null
}

export type OrderAccessScope =
  { kind: "admin" } | { kind: "customer"; userId: string }
```

Admin order shapes contain `allocatedUnit: AllocatedPedalUnit | null`. Customer shapes have no such key. Change `getOrderById(orderId, scope)` so callers cannot imply privilege through `undefined`.

- [ ] **Step 5: Make order loading privacy-aware**

`queryOrders` receives `includeAllocatedUnit`. When false, its SQL has no allocation/unit joins and the mapper omits the key. When true, left join the unique allocation and unit and map:

```ts
allocatedUnit: row.allocated_asset_tag
  ? {
      assetTag: row.allocated_asset_tag,
      serialNumber: row.allocated_serial_number,
    }
  : null
```

Customer list/detail pass false; admin list/detail and transition reload pass true.

- [ ] **Step 6: Replace quantity aggregation with unit selection**

Include `order_item_id` in the locked order row. For `pending -> confirmed`:

1. lock and validate the model row;
2. select the first `available` unit ordered by ID;
3. exclude units with overlapping allocations whose order is `confirmed`, `packing`, `shipped`, or `delivered`;
4. lock the selected unit `FOR UPDATE OF pu`;
5. insert the allocation with `adminUserId` before status/event updates.

Use inclusive date ranges to preserve current rental-day semantics. If no unit is selected, throw the existing `INSUFFICIENT_AVAILABILITY` error. All writes remain inside the existing rollback block.

- [ ] **Step 7: Run green and full backend database tests**

Run:

```bash
pnpm test
pnpm test:integration
pnpm build
git diff --check
```

Use the isolated database URL. Expected: all fast tests and all PostgreSQL integration tests pass.

- [ ] **Step 8: Commit the backend allocation slice**

```bash
git add src/features/orders/orders.types.ts \
  src/features/orders/orders.repo.ts \
  src/features/orders/orders.repo.integration.test.ts
git commit -m "feat(orders): allocate physical units"
```

---

### Task 3: Enforce the HTTP privacy boundary

**Files:**

- Modify: `../tonebox_server/src/features/orders/orders.routes.ts`
- Modify: `../tonebox_server/src/features/orders/orders.routes.test.ts`

**Interfaces:**

- Consumes: `OrderAccessScope` from Task 2.
- Produces: customer-safe order JSON and admin allocation JSON without new endpoints.

- [ ] **Step 1: Write failing route assertions**

Use a customer fixture without `allocatedUnit` and an admin fixture with:

```ts
allocatedUnit: {
  assetTag: 'TB-P000001-U001',
  serialNumber: 'DM-2026-001',
}
```

Assert customer list/detail serialized JSON has no `allocatedUnit`, `assetTag`, `serialNumber`, or unit ID. Assert admin list/detail/transition response contains the asset tag and serial. Assert repository calls use `{ kind: 'customer', userId }` and `{ kind: 'admin' }` exactly.

- [ ] **Step 2: Run route tests red**

```bash
pnpm vitest run src/features/orders/orders.routes.test.ts
```

Expected: old repository call signature and fixtures fail.

- [ ] **Step 3: Pass explicit scope from Hono routes**

For `/orders/:id`, build scope from the authenticated role. Keep existing owner-not-found behavior. No new request fields or endpoints are introduced.

- [ ] **Step 4: Verify and commit**

```bash
pnpm vitest run src/features/orders/orders.routes.test.ts
pnpm test
pnpm build
git diff --check
git add src/features/orders/orders.routes.ts src/features/orders/orders.routes.test.ts
git commit -m "feat(orders): protect unit allocation details"
```

---

### Task 4: Show allocations only when the API provides them

**Files:**

- Modify: `src/features/orders/orders.types.ts`
- Modify: `src/features/orders/AdminOrdersPage.tsx`
- Modify: `src/features/orders/OrderDetailPage.tsx`
- Modify: `src/features/orders/AdminOrdersPage.test.tsx`
- Modify: `src/features/orders/order-components.test.tsx`
- Modify: `src/i18n/translation.ts`

**Interfaces:**

- Consumes: optional `OrderDetail.allocatedUnit` from admin API responses.
- Produces: small admin-only allocation details in existing queue cards and detail layout.

- [ ] **Step 1: Add failing component tests**

Extend the admin confirmed-order fixture with an allocated unit and assert the queue renders `TB-P000001-U001` and `DM-2026-001`. Render order detail once with the allocation and once without it; assert the first shows the allocation section and the customer-shaped fixture does not show asset or serial labels.

- [ ] **Step 2: Run focused red tests**

```bash
pnpm vitest run src/features/orders/AdminOrdersPage.test.tsx src/features/orders/order-components.test.tsx
```

Expected: TypeScript/DOM failures because the type and allocation UI do not exist.

- [ ] **Step 3: Add the optional frontend type and copy**

```ts
allocatedUnit?: {
  assetTag: string
  serialNumber: string | null
} | null
```

Add Chinese and English keys for assigned unit, asset tag, serial number, and serial-not-recorded. Do not mention internal IDs.

- [ ] **Step 4: Render allocation details without redesign**

In admin queue cards, add a compact definition list only when `allocatedUnit` is truthy. In order detail, add a bordered section in the main column under the order summary only when the key is truthy. Customer payloads omit the key, so no customer UI or copy is rendered.

- [ ] **Step 5: Verify and commit frontend behavior**

```bash
pnpm vitest run src/features/orders/AdminOrdersPage.test.tsx src/features/orders/order-components.test.tsx
pnpm test
pnpm lint
pnpm typecheck
pnpm build
git diff --check
git add src/features/orders/orders.types.ts \
  src/features/orders/AdminOrdersPage.tsx \
  src/features/orders/OrderDetailPage.tsx \
  src/features/orders/AdminOrdersPage.test.tsx \
  src/features/orders/order-components.test.tsx \
  src/i18n/translation.ts
git commit -m "feat(orders): display allocated units to admins"
```

---

### Task 5: Validate migration guard and real user paths

**Files:**

- Modify the closest owning test first if acceptance exposes a defect.
- No permanent acceptance script is required.

**Interfaces:**

- Validates the production migrations, real HTTP/session boundary, PostgreSQL allocation semantics, responsive UI, and cleanup.

- [ ] **Step 1: Rehearse migration guard**

Create `tonebox_codex_unit_guard_20260808`, migrate only through 003, seed, insert one precisely named confirmed order and item, then run the new migration runner. Assert 004 fails with `Cannot migrate active orders without physical unit mapping` and that schema version 004 was not recorded. Delete the temporary database after collecting evidence.

- [ ] **Step 2: Start only isolated acceptance services**

Use worktree code, the isolated database, backend `3012`, and frontend `5182`. Confirm the existing user PIDs and ports `3001/5173` are unchanged. Only stop the `3012/5182` processes afterward.

- [ ] **Step 3: Create precisely named browser fixtures**

Create `codex_unit_customer_20260808`, `codex_unit_admin_20260808`, model `CODEX_UNIT_BROWSER_MODEL_20260808`, units `CODEX_UNIT_BROWSER_001_20260808` and `CODEX_UNIT_BROWSER_002_20260808`, and one order whose shipping fields contain `CODEX_UNIT_BROWSER_ORDER_20260808`.

If the browser still cannot drive the native date picker, create the order through real HTTP for the same customer and record that exact evidence split.

- [ ] **Step 4: Exercise customer/admin privacy and allocation**

Use the real browser to confirm the customer pending detail contains no asset tag. Log in as admin, confirm the order, assert the chosen asset tag appears, and advance through returned. Switch back to customer and assert six events plus absence of asset and serial values. At 390px assert `scrollWidth === innerWidth` and allocation content remains readable in the admin view.

- [ ] **Step 5: Prove database state and cleanup**

Before cleanup, query allocation actor, unit, order status, and six events. Then delete exact browser orders, sessions, accounts, model, and units. Query all exact names and require zero rows. Re-run PostgreSQL integration tests and require their `CODEX_UNIT_*_20260808` leftovers to be zero.

---

### Task 6: Consolidate durable documentation

**Files:**

- Modify: `HANDOFF.md`
- Modify: `docs/project-status.md`
- Modify: `docs/architecture.md`
- Modify: `docs/decisions.md`
- Modify: `docs/case-studies/dual-role-rental-agent-workflow.md`
- Modify: `../tonebox_server/README.md`
- Delete: `docs/superpowers/specs/2026-08-08-tonebox-unit-inventory-allocation-design.md`
- Delete: `docs/superpowers/plans/2026-08-08-tonebox-unit-inventory-allocation.md`

**Interfaces:**

- Produces: one current handoff and stable project/API/architecture knowledge; completed execution artifacts remain in Git history only.

- [ ] **Step 1: Update canonical facts**

Document unit authority, table responsibilities, lock order, privacy split, migration cutover, API shape, browser/DB evidence, exact test counts, known native-date/light-mode boundary, and the next smallest recommendation. Correct the runbook so frontend API host, backend bind host, and CORS origin are explicitly aligned.

- [ ] **Step 2: Remove the completed spec and plan**

Delete both files after their stable conclusions are represented in canonical docs. Do not add another handoff.

- [ ] **Step 3: Verify documentation and commit in each repository**

Frontend:

```bash
pnpm exec prettier --check HANDOFF.md README.md docs
git diff --check
git add HANDOFF.md docs
git commit -m "docs: record unit inventory milestone"
```

Backend:

```bash
git diff --check
git add README.md
git commit -m "docs: document unit allocation"
```

---

### Task 7: Independent review, final verification, and cutover

**Files:**

- Any file needed to fix a Critical or Important review finding, always with a failing regression test first.

- [ ] **Step 1: Request independent read-only code review**

Give the reviewer the design, plan, both repository base/head SHAs, and the user requirements. Require severity, file/line evidence, migration/security/privacy/concurrency scrutiny, and a merge verdict. Fix every Critical and Important issue before proceeding.

- [ ] **Step 2: Run fresh full frontend verification**

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
git diff --check
```

- [ ] **Step 3: Run fresh full backend verification**

Against `tonebox_codex_unit_20260808`:

```bash
pnpm test
pnpm test:integration
pnpm build
pnpm audit --prod
git diff --check
```

- [ ] **Step 4: Preserve the user's live backend during cutover**

On the user database, verify the active-order guard precondition. Apply only migration 004 and record it using the same transaction semantics as the migration runner. Fast-forward backend `main`, wait for the existing watcher to serve the new code successfully, then run `pnpm db:migrate` to apply 005. Query that `stock_count` is absent, 21 units exist, `/health` succeeds, and the catalog still returns nine models.

- [ ] **Step 5: Fast-forward both repositories and clean worktrees**

For each repository, merge `codex/unit-inventory-allocation` into `main` with `--ff-only`, rerun the relevant tests from `main`, remove the owned `.worktrees/unit-inventory`, prune worktrees, and delete the temporary branch. Confirm only `main` remains and the original frontend untracked tool directories are untouched.

- [ ] **Step 6: Drop temporary validation databases and prove final hygiene**

Terminate only connections to `tonebox_codex_unit_20260808` and `tonebox_codex_unit_guard_20260808`, drop those exact databases, then query `pg_database` and require zero matches. Stop only acceptance services started by this task. Confirm original user PIDs remain running and no `CODEX_UNIT_*_20260808` rows remain in the user database.
