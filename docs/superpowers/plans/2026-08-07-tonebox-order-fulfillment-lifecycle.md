# ToneBox Order Fulfillment Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an admin advance confirmed rentals through packing, shipment, delivery, and return while preserving transactional events, inventory rules, and customer-visible history.

**Architecture:** Keep the existing status PATCH endpoint and make a pure backend workflow module authoritative for legal edges and event metadata. The PostgreSQL repository locks and validates every transition in one transaction; the React admin page uses a small presentation workflow to show status filters and legal actions, while TanStack Query keeps source and destination queues coherent.

**Tech Stack:** TypeScript 6, Hono 4, Zod 4, PostgreSQL, Vitest, React 19, TanStack Query 5, Testing Library, Vite 8, pnpm 11.

## Global Constraints

- Valid edges are exactly `pending -> confirmed|cancelled -> terminal` and `confirmed -> packing -> shipped -> delivered -> returned`.
- `confirmed`, `packing`, `shipped`, and `delivered` reserve inventory; `pending`, `returned`, and `cancelled` do not.
- Unsupported target bodies return `400 INVALID_ORDER_TRANSITION`; invalid stored-state edges return `409 INVALID_ORDER_TRANSITION`.
- Every committed transition updates the order and inserts exactly one event with the admin actor in the same transaction.
- No migration, payment, carrier integration, customer cancellation, serialized inventory, notification, or production deployment work.
- PostgreSQL bigint IDs remain strings across every boundary.
- Work in short-lived `codex/order-fulfillment-lifecycle` branches in both repositories, then fast-forward to `main` and delete the branches after full verification.
- Preserve frontend untracked `.agents/`, `.superpowers/`, and `.vscode/` directories.

---

## File Map

### Backend repository: `../tonebox_server`

- Create `src/features/orders/orders.workflow.ts`: authoritative state graph and event metadata.
- Create `src/features/orders/orders.workflow.test.ts`: pure legal/illegal edge coverage.
- Modify `src/features/orders/orders.schemas.ts` and test: accept all legal targets except `pending`.
- Modify `src/features/orders/orders.types.ts`: rename the transition target type.
- Modify `src/features/orders/orders.repo.ts`: general transactional transition method.
- Modify `src/features/orders/orders.routes.ts` and test: use the general method and stable errors.
- Modify `src/features/orders/orders.repo.integration.test.ts`: full lifecycle, actor, rollback, and existing inventory regression.

### Frontend repository: `.`

- Create `src/features/orders/admin-order-workflow.ts`: ordered filters and displayable target graph.
- Create `src/features/orders/admin-order-workflow.test.ts`: pure presentation rules.
- Modify `src/features/orders/orders.types.ts`: general admin transition type.
- Modify `src/features/orders/api.ts` and test: send every lifecycle target.
- Modify `src/features/orders/AdminOrdersPage.tsx` and test: status filters, legal actions, cache behavior, terminal state.
- Modify `src/i18n/translation.ts`: admin workflow copy and lifecycle event translations.
- Modify `src/features/orders/order-components.test.tsx`: customer timeline translation evidence.
- Modify `HANDOFF.md`, `docs/project-status.md`, `docs/architecture.md`, and `docs/decisions.md` at milestone close.
- Delete this plan and its design from the final working tree after durable conclusions are merged into canonical docs.

---

### Task 0: Confirm the pre-feature browser baseline

**Files:**

- No source files unless the smoke test exposes a regression.

- [ ] **Step 1: Start the documented services**

Run the backend with `pnpm dev` in `../tonebox_server` and the frontend with `VITE_API_BASE_URL=http://127.0.0.1:3001 pnpm dev` in this repository, using the ignored local environment files.

- [ ] **Step 2: Walk the existing dual-role flow**

Use a customer session to create a dated request, inspect its pending detail, switch to admin to confirm it, then switch back to customer and verify the confirmed timeline. Also inspect 390px and light mode. If native date injection remains unsupported, record that exact boundary and use the existing component/API/browser evidence split.

- [ ] **Step 3: Stop on a baseline regression**

If the existing flow is broken, add the narrowest failing test, repair it, rerun the full baseline, and commit the repair before beginning Task 1. If the baseline passes, make no source commit.

---

### Task 1: Establish the backend state machine

**Files:**

- Create: `../tonebox_server/src/features/orders/orders.workflow.ts`
- Create: `../tonebox_server/src/features/orders/orders.workflow.test.ts`
- Modify: `../tonebox_server/src/features/orders/orders.types.ts`

**Interfaces:**

- Consumes: existing `OrderStatus` and `OrderDomainError`.
- Produces: `AdminOrderTransition`, `OrderTransition`, and `getOrderTransition(current, target)`.

- [ ] **Step 1: Write the failing pure workflow tests**

```ts
import { describe, expect, it } from "vitest"

import { OrderDomainError } from "./orders.errors.js"
import { getOrderTransition } from "./orders.workflow.js"

describe("order fulfillment workflow", () => {
  it.each([
    ["pending", "confirmed", "order_confirmed"],
    ["pending", "cancelled", "order_cancelled"],
    ["confirmed", "packing", "order_packing"],
    ["packing", "shipped", "order_shipped"],
    ["shipped", "delivered", "order_delivered"],
    ["delivered", "returned", "order_returned"],
  ] as const)("allows %s -> %s", (current, target, eventType) => {
    expect(getOrderTransition(current, target)).toMatchObject({ eventType })
  })

  it.each([
    ["pending", "shipped"],
    ["confirmed", "confirmed"],
    ["packing", "confirmed"],
    ["returned", "packing"],
    ["cancelled", "confirmed"],
  ] as const)("rejects %s -> %s", (current, target) => {
    expect(() => getOrderTransition(current, target)).toThrow(
      new OrderDomainError(
        "INVALID_ORDER_TRANSITION",
        `Cannot transition order from ${current} to ${target}`
      )
    )
  })
})
```

- [ ] **Step 2: Run the test and confirm the missing-module failure**

Run: `pnpm vitest run src/features/orders/orders.workflow.test.ts`

Expected: FAIL because `orders.workflow.ts` does not exist.

- [ ] **Step 3: Add the transition target type and workflow module**

```ts
export type AdminOrderTransition = Exclude<OrderStatus, "pending">

export type OrderTransition = {
  eventType: string
  eventTitle: string
}

const transitions: Record<
  OrderStatus,
  Partial<Record<AdminOrderTransition, OrderTransition>>
> = {
  pending: {
    confirmed: {
      eventType: "order_confirmed",
      eventTitle: "Rental request confirmed",
    },
    cancelled: {
      eventType: "order_cancelled",
      eventTitle: "Rental request cancelled",
    },
  },
  confirmed: {
    packing: {
      eventType: "order_packing",
      eventTitle: "Order is being packed",
    },
  },
  packing: {
    shipped: { eventType: "order_shipped", eventTitle: "Order shipped" },
  },
  shipped: {
    delivered: { eventType: "order_delivered", eventTitle: "Order delivered" },
  },
  delivered: {
    returned: { eventType: "order_returned", eventTitle: "Order returned" },
  },
  returned: {},
  cancelled: {},
}
```

`getOrderTransition` must look up the edge and throw `OrderDomainError` with the exact message asserted above when absent.

- [ ] **Step 4: Run focused backend tests**

Run: `pnpm vitest run src/features/orders/orders.workflow.test.ts`

Expected: the workflow test file passes.

- [ ] **Step 5: Commit the backend workflow**

```bash
git add src/features/orders/orders.types.ts src/features/orders/orders.workflow.ts src/features/orders/orders.workflow.test.ts
git commit -m "feat(orders): define fulfillment state machine"
```

---

### Task 2: Implement the backend lifecycle vertical slice

**Files:**

- Modify: `../tonebox_server/src/features/orders/orders.schemas.ts`
- Modify: `../tonebox_server/src/features/orders/orders.schemas.test.ts`
- Modify: `../tonebox_server/src/features/orders/orders.routes.ts`
- Modify: `../tonebox_server/src/features/orders/orders.routes.test.ts`
- Modify: `../tonebox_server/src/features/orders/orders.repo.ts`
- Modify: `../tonebox_server/src/features/orders/orders.repo.integration.test.ts`

**Interfaces:**

- Consumes: `AdminOrderTransition` and `getOrderTransition(current, target)` from Task 1.
- Produces: `OrdersRepository.transitionOrderStatus(orderId, status, adminUserId)` and the unchanged status endpoint with six legal target bodies.

- [ ] **Step 1: Extend schema, route, and PostgreSQL tests before implementation**

Schema cases must accept `confirmed`, `cancelled`, `packing`, `shipped`, `delivered`, and `returned`; they must reject `pending` and `unknown`.

Route tests must assert:

```ts
expect(repository.transitionOrderStatus).toHaveBeenCalledWith(
  "10",
  "packing",
  admin.id
)
```

and retain customer `403`, missing `404`, domain `409`, malformed target `400`, and unexpected repository `500` coverage.

Create a disposable order on the existing integration availability pedal and advance it through:

```ts
const targets = [
  "confirmed",
  "packing",
  "shipped",
  "delivered",
  "returned",
] as const
let current = created

for (const target of targets) {
  current =
    (await repository.transitionOrderStatus(current.id, target, adminId)) ??
    current
  expect(current.status).toBe(target)
}
```

Query `order_events` and assert event types are `order_created`, `order_confirmed`, `order_packing`, `order_shipped`, `order_delivered`, `order_returned` in ID order, with every lifecycle event attributed to `adminId`.

Create a second pending order, attempt `pending -> shipped`, assert `INVALID_ORDER_TRANSITION`, then query that its status remains `pending` and its event count remains `1`.

- [ ] **Step 2: Run focused and integration tests and confirm failures**

Run: `pnpm vitest run src/features/orders/orders.schemas.test.ts src/features/orders/orders.routes.test.ts && pnpm test:integration`

Expected: FAIL because lifecycle targets are rejected and `transitionOrderStatus` is not implemented.

- [ ] **Step 3: Expand the contract and generalize the transaction**

```ts
export const transitionOrderSchema = z.object({
  status: z.enum([
    "confirmed",
    "cancelled",
    "packing",
    "shipped",
    "delivered",
    "returned",
  ]),
})
```

Change the validation message to `Order status is not a supported transition target`. Rename route, repository interface, implementation, and test-double calls from `transitionPendingOrder` to `transitionOrderStatus`.

Rename `PendingOrderRow` to `TransitionOrderRow` and `transitionPendingOrder` to `transitionOrderStatus`. After the locked order is loaded, call:

```ts
const transition = getOrderTransition(order.status, status)
```

Keep the existing pedal lock and overlap calculation behind:

```ts
if (order.status === "pending" && status === "confirmed") {
  // unchanged inventory transaction
}
```

Insert `transition.eventType` and `transition.eventTitle` instead of the two-branch event conditional. Preserve rollback, `null` on missing order, reload-before-commit, and reserved status values.

- [ ] **Step 4: Run all backend tests**

Run: `pnpm test && pnpm test:integration && pnpm build`

Expected: fast suite, PostgreSQL integration suite, and TypeScript build all pass.

- [ ] **Step 5: Commit the backend lifecycle**

```bash
git add src/features/orders/orders.schemas.ts src/features/orders/orders.schemas.test.ts src/features/orders/orders.routes.ts src/features/orders/orders.routes.test.ts src/features/orders/orders.repo.ts src/features/orders/orders.repo.integration.test.ts
git commit -m "feat(orders): persist fulfillment transitions"
```

---

### Task 3: Define frontend admin workflow and API types

**Files:**

- Create: `src/features/orders/admin-order-workflow.ts`
- Create: `src/features/orders/admin-order-workflow.test.ts`
- Modify: `src/features/orders/orders.types.ts`
- Modify: `src/features/orders/api.ts`
- Modify: `src/features/orders/api.test.ts`

**Interfaces:**

- Produces: `ADMIN_ORDER_STATUSES`, `getAdminOrderTransitions(status)`, and `AdminOrderTransition`.
- Consumed by: `AdminOrdersPage` in Task 4.

- [ ] **Step 1: Write failing presentation workflow and API tests**

```ts
expect(ADMIN_ORDER_STATUSES).toEqual([
  "pending",
  "confirmed",
  "packing",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
])
expect(getAdminOrderTransitions("pending")).toEqual(["confirmed", "cancelled"])
expect(getAdminOrderTransitions("confirmed")).toEqual(["packing"])
expect(getAdminOrderTransitions("delivered")).toEqual(["returned"])
expect(getAdminOrderTransitions("returned")).toEqual([])
```

API test: `transitionOrder('10', 'packing')` sends `PATCH /admin/orders/10/status` with JSON `{ status: 'packing' }`.

- [ ] **Step 2: Run focused tests and confirm failures**

Run: `pnpm vitest run src/features/orders/admin-order-workflow.test.ts src/features/orders/api.test.ts`

Expected: FAIL because the workflow module and general type do not exist.

- [ ] **Step 3: Implement the frontend workflow and type rename**

```ts
export type AdminOrderTransition = Exclude<OrderStatus, "pending">

export const ADMIN_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packing",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const satisfies readonly OrderStatus[]

const transitions: Record<OrderStatus, readonly AdminOrderTransition[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packing"],
  packing: ["shipped"],
  shipped: ["delivered"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
}
```

Return the readonly array from `getAdminOrderTransitions`. Update `transitionOrder` to accept `AdminOrderTransition`.

- [ ] **Step 4: Run focused frontend tests**

Run: `pnpm vitest run src/features/orders/admin-order-workflow.test.ts src/features/orders/api.test.ts`

Expected: both test files pass.

- [ ] **Step 5: Commit the frontend workflow contract**

```bash
git add src/features/orders/admin-order-workflow.ts src/features/orders/admin-order-workflow.test.ts src/features/orders/orders.types.ts src/features/orders/api.ts src/features/orders/api.test.ts
git commit -m "feat(orders): define admin fulfillment actions"
```

---

### Task 4: Add status queues and lifecycle controls to the admin page

**Files:**

- Modify: `src/features/orders/AdminOrdersPage.tsx`
- Modify: `src/features/orders/AdminOrdersPage.test.tsx`
- Modify: `src/i18n/translation.ts`

**Interfaces:**

- Consumes: `ADMIN_ORDER_STATUSES`, `getAdminOrderTransitions`, `AdminOrderTransition`, existing query options, and `transitionOrder`.
- Produces: accessible status filters and source-aware transition mutations.

- [ ] **Step 1: Add failing component tests**

Cover these behaviors with API mocks:

1. pending queue retains confirm and cancel;
2. clicking the confirmed filter calls `listAdminOrders('confirmed', expect.anything())` and shows only `开始备货`;
3. packing, shipped, and delivered fixtures show `标记已发货`, `标记已送达`, and `确认已归还` respectively;
4. returned and cancelled fixtures show `当前状态无需进一步操作` and no transition button;
5. a successful transition removes the order from its source queue and invalidates `adminOrderKeys.all`;
6. `INVALID_ORDER_TRANSITION` keeps the order visible and shows lifecycle-neutral conflict copy.

- [ ] **Step 2: Run the admin component test and confirm failure**

Run: `pnpm vitest run src/features/orders/AdminOrdersPage.test.tsx`

Expected: FAIL because the page only queries pending and only knows confirm/cancel.

- [ ] **Step 3: Implement selected status, filters, and source-aware mutation**

Use:

```ts
const [selectedStatus, setSelectedStatus] = useState<OrderStatus>("pending")
const ordersQuery = useQuery(adminOrdersQueryOptions(selectedStatus))

type TransitionVariables = {
  id: string
  sourceStatus: OrderStatus
  targetStatus: AdminOrderTransition
}
```

On success:

```ts
queryClient.setQueryData(orderKeys.detail(order.id), order)
queryClient.setQueryData<OrderDetail[]>(
  adminOrderKeys.list(variables.sourceStatus),
  (current = []) => current.filter((item) => item.id !== order.id)
)
void queryClient.invalidateQueries({ queryKey: adminOrderKeys.all })
```

Render filter buttons with `aria-pressed={status === selectedStatus}` and labels from existing order status translations. Render actions from `getAdminOrderTransitions(order.status)`; only `cancelled` uses destructive styling and `window.confirm`.

Add explicit Chinese and English translation keys for queue labels, action labels, in-progress labels, terminal copy, success copy, and lifecycle-neutral transition conflicts.

- [ ] **Step 4: Run admin and related frontend tests**

Run: `pnpm vitest run src/features/orders/AdminOrdersPage.test.tsx src/features/orders/admin-order-workflow.test.ts src/features/orders/api.test.ts`

Expected: all focused admin workflow tests pass.

- [ ] **Step 5: Commit the admin lifecycle UI**

```bash
git add src/features/orders/AdminOrdersPage.tsx src/features/orders/AdminOrdersPage.test.tsx src/i18n/translation.ts
git commit -m "feat(orders): add admin fulfillment queues"
```

---

### Task 5: Prove customer lifecycle history

**Files:**

- Modify: `src/i18n/translation.ts`
- Modify: `src/features/orders/order-components.test.tsx`

**Interfaces:**

- Consumes: existing `getOrderEventTitle` and `OrderDetailPage` event list.
- Produces: translated `order_packing`, `order_shipped`, `order_delivered`, and `order_returned` timeline titles.

- [ ] **Step 1: Add a failing customer detail fixture**

Extend an order detail fixture with the four lifecycle events. Assert the Chinese UI renders `订单备货中`, `订单已发货`, `订单已送达`, and `订单已归还`; switch locale and assert the corresponding English titles.

- [ ] **Step 2: Run the component test and confirm missing translation failures**

Run: `pnpm vitest run src/features/orders/order-components.test.tsx`

Expected: FAIL because the new event keys fall back to backend English titles in Chinese mode.

- [ ] **Step 3: Add event translations**

Add `orders.event.order_packing`, `orders.event.order_shipped`, `orders.event.order_delivered`, and `orders.event.order_returned` in both locale dictionaries, without changing backend event payloads.

- [ ] **Step 4: Run the full frontend quality gate**

Run: `pnpm test && pnpm lint && pnpm typecheck && pnpm build`

Expected: 0 failing tests, 0 lint errors, successful TypeScript and Vite builds.

- [ ] **Step 5: Commit customer history support**

```bash
git add src/i18n/translation.ts src/features/orders/order-components.test.tsx
git commit -m "feat(orders): translate fulfillment timeline"
```

---

### Task 6: Run real lifecycle acceptance and clean test state

**Files:**

- No production file is required unless acceptance exposes a defect.
- Update tests in the closest owning feature if a defect is found, using a red-green cycle before the fix.

- [ ] **Step 1: Run the pre-feature manual browser baseline**

Start both services with the documented local environment. Verify customer login, native-date submission, pending detail, admin confirmation, and customer confirmed timeline. Record any browser-control limitation exactly.

- [ ] **Step 2: Exercise the real PostgreSQL lifecycle**

Use a disposable order/account or a uniquely tagged order. Advance it through confirmed, packing, shipped, delivered, and returned using real HTTP sessions and the admin UI wherever browser control supports it.

- [ ] **Step 3: Verify customer history**

Return to the customer UI and confirm the final `returned` status and six ordered events from submission through return.

- [ ] **Step 4: Clean and prove cleanup**

Delete only disposable orders, sessions, users, and any test pedals by their explicit IDs or unique tags. Query those identifiers afterward and require zero remaining rows. Never delete seeded `neo` or `ydp` users.

- [ ] **Step 5: Re-run database integration tests after cleanup**

Run: `pnpm test:integration`

Expected: all PostgreSQL integration tests pass and leave no tagged rows.

---

### Task 7: Consolidate milestone documentation and finish branches

**Files:**

- Modify: `HANDOFF.md`
- Modify: `docs/project-status.md`
- Modify: `docs/architecture.md`
- Modify: `docs/decisions.md`
- Delete: `docs/superpowers/specs/2026-08-07-tonebox-order-fulfillment-lifecycle-design.md`
- Delete: `docs/superpowers/plans/2026-08-07-tonebox-order-fulfillment-lifecycle.md`
- Modify: `../tonebox_server/README.md` only if its API or verification description is stale.

- [ ] **Step 1: Update canonical facts**

Record the finished lifecycle, state graph, event transaction, admin/customer UI, real acceptance evidence, known browser limits, fresh test counts, and the next single recommended milestone. Update the unique handoff in place; do not create another handoff.

- [ ] **Step 2: Remove execution artifacts from the working tree**

Delete this plan and its design with `apply_patch`. Their committed versions remain recoverable from Git history.

- [ ] **Step 3: Run final frontend verification**

Run:

```bash
pnpm exec prettier --check HANDOFF.md README.md docs/project-status.md docs/architecture.md docs/decisions.md docs/case-studies/dual-role-rental-agent-workflow.md docs/agent-collaboration-methodology.md docs/product-media-attribution.md
pnpm test
pnpm lint
pnpm typecheck
pnpm build
pnpm audit --prod
git diff --check
```

- [ ] **Step 4: Run final backend verification**

Run:

```bash
pnpm test
pnpm test:integration
pnpm build
pnpm audit --prod
git diff --check
```

- [ ] **Step 5: Commit documentation in each repository**

Frontend:

```bash
git add HANDOFF.md docs
git commit -m "docs: record fulfillment lifecycle milestone"
```

Backend, only if README changed:

```bash
git add README.md
git commit -m "docs: document fulfillment lifecycle"
```

- [ ] **Step 6: Fast-forward and clean branches**

For each repository, switch to `main`, merge its `codex/order-fulfillment-lifecycle` branch with `--ff-only`, re-run the relevant test suite on `main`, then delete the merged feature branch with `git branch -d`. Confirm each repository has only local `main`, no remote branches, and one worktree.
