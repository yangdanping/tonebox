# ToneBox Order Fulfillment Lifecycle Design

> Date: 2026-08-07
> Status: approved for implementation under the project owner's autonomous-execution instruction
> Scope: backend order state machine, admin operations, customer timeline, and end-to-end verification

## Goal

Extend the completed dual-role rental request flow into a minimal fulfillment lifecycle. After an admin confirms a request, the same admin role can move it through packing, shipment, delivery, and return. Customers can see every resulting state and event without adding payment, carrier tracking, or serialized inventory.

The milestone is complete when a real PostgreSQL order can move through the entire valid chain, invalid transitions are rejected without partial writes, the admin UI exposes only legal actions, and the customer UI displays the resulting timeline.

## Existing Baseline

- `pending` customer requests do not reserve stock.
- An admin can move `pending` to `confirmed` or `cancelled`.
- Confirmation locks the order and pedal, then checks overlapping reserved quantities.
- Reserved statuses are already `confirmed`, `packing`, `shipped`, and `delivered`.
- The database check constraint already accepts all seven order statuses.
- The admin list API already filters by any order status.
- The frontend already translates all seven status labels and renders arbitrary order events.

No database migration is required for this milestone.

## Non-Goals

- Payment, refunds, or deposit settlement
- Carrier APIs, tracking numbers, or live logistics points
- Customer cancellation, rescheduling, or extension
- Serialized physical units, condition grading, or media upload
- Notifications, production deployment, or observability
- Backward transitions, skipped transitions, or reopening terminal orders

## Approaches Considered

### 1. One status endpoint backed by a server state machine — selected

Keep `PATCH /admin/orders/:id/status`. Accept a target status, lock the order, validate the current-to-target edge, perform any edge-specific checks, update the order, and add an event in one transaction.

This preserves the current contract, centralizes business rules, and requires no route proliferation.

### 2. One endpoint per operation

Routes such as `/pack`, `/ship`, and `/return` make action names explicit, but duplicate authentication, validation, error mapping, repository calls, and tests. The lifecycle is too small to justify the extra HTTP surface.

### 3. Client-submitted source and target with compare-and-swap

Submitting both statuses could detect stale clients directly in SQL, but it makes the client repeat business rules and still requires authoritative validation on the server. Locking and validating the stored status already provides the required concurrency guarantee.

## Authoritative State Machine

| Current     | Allowed target             | Inventory behavior          |
| ----------- | -------------------------- | --------------------------- |
| `pending`   | `confirmed` or `cancelled` | confirm checks/reserves     |
| `confirmed` | `packing`                  | remains reserved            |
| `packing`   | `shipped`                  | remains reserved            |
| `shipped`   | `delivered`                | remains reserved            |
| `delivered` | `returned`                 | becomes available afterward |
| `returned`  | none                       | not reserved                |
| `cancelled` | none                       | not reserved                |

The server is authoritative. The frontend may duplicate this small graph only to decide which controls to display; a stale or modified client cannot bypass repository validation.

## API Contract

The existing endpoint remains:

```http
PATCH /admin/orders/:id/status
Content-Type: application/json

{ "status": "packing" }
```

Accepted target values are `confirmed`, `cancelled`, `packing`, `shipped`, `delivered`, and `returned`. `pending` is never a target.

Responses:

- `200` with the updated `OrderDetail` for a valid transition;
- `400 INVALID_ORDER_TRANSITION` when the body contains an unsupported target;
- `401` or `403` from existing authentication and role middleware;
- `404 ORDER_NOT_FOUND` when the order does not exist;
- `409 INVALID_ORDER_TRANSITION` for a valid target that is illegal from the stored state;
- `409 INSUFFICIENT_AVAILABILITY` when `pending -> confirmed` loses the inventory race;
- unexpected infrastructure failures continue through the global `500` boundary.

Repeated requests are not treated as idempotent success. Once the first transaction commits, the repeated target is invalid from the new stored state and returns `409`. This makes stale operator actions visible instead of hiding them.

## Backend Design

### Pure workflow module

Add a focused module containing:

- the allowed transition graph;
- a function that validates and returns transition metadata;
- event type and fallback English title for each target.

The module has no database or Hono dependency and receives the stored current status plus requested target. It throws `OrderDomainError('INVALID_ORDER_TRANSITION', ...)` for missing edges.

### Schema and types

Expand the transition Zod enum to all six legal target values. Rename the inferred type and repository method so neither implies that every transition starts at `pending`.

### Transaction

`transitionOrderStatus` will:

1. begin a transaction;
2. select the order and its item using `FOR UPDATE OF o`;
3. return `null` if absent;
4. validate the stored status and requested target with the pure workflow module;
5. only for `pending -> confirmed`, lock the pedal and run the existing overlap calculation;
6. update `orders.status` and `updated_at`;
7. insert the matching `order_events` row with `created_by_user_id` set to the admin;
8. reload the order, commit, and return it;
9. roll back every domain or infrastructure error.

The existing pedal lock serializes competing confirmations. Later lifecycle transitions only serialize on the order row; they do not need to lock the pedal because they never change whether that order is reserved until `returned`, and the order row prevents two next-step actions from both succeeding.

## Frontend Design

### Workflow helpers

Add a small frontend workflow module containing:

- the ordered seven-status filter list;
- the displayable admin targets for each current status;
- target-specific action and pending labels.

The server still validates every transition.

### Admin page

The admin page keeps one status query active at a time. A compact filter control switches among all seven statuses and is represented with real buttons plus `aria-pressed`.

Each order card:

- displays its actual status;
- shows confirm and cancel only for `pending`;
- shows exactly one forward action for `confirmed`, `packing`, `shipped`, and `delivered`;
- shows a read-only terminal message for `returned` and `cancelled`;
- confirms cancellation but does not add confirmation dialogs to routine forward operations.

On success, the page updates the detail cache, removes the item from its source-status list immediately, and invalidates admin list queries so any previously cached destination list refreshes. On `409`, the item remains visible and the existing conflict message is reused with lifecycle-neutral copy.

### Customer detail

No structural change is required. Existing status and event rendering will display new values once translation keys for the new event types exist. Component tests will prove the new event titles appear in both supported locales.

## Event Contract

| Target      | Event type        | Fallback title           |
| ----------- | ----------------- | ------------------------ |
| `confirmed` | `order_confirmed` | Rental request confirmed |
| `cancelled` | `order_cancelled` | Rental request cancelled |
| `packing`   | `order_packing`   | Order is being packed    |
| `shipped`   | `order_shipped`   | Order shipped            |
| `delivered` | `order_delivered` | Order delivered          |
| `returned`  | `order_returned`  | Order returned           |

Descriptions remain empty for this milestone because no tracking number, location, or operator note exists. The actor remains available through `created_by_user_id` even though `OrderDetail` does not expose actor details yet.

## Testing Strategy

### Backend

- Pure workflow tests cover every legal edge and representative skip, repeat, backward, and terminal attempts.
- Schema tests accept all six targets and reject `pending` and unknown values.
- Route tests verify admin authorization, repository calls, `400`, `404`, `409`, and unexpected `500` behavior.
- PostgreSQL integration tests run the full valid chain, verify ordered event rows and admin actor IDs, reject a skipped transition without status/event changes, and retain the existing concurrent confirmation test.

### Frontend

- Workflow tests cover status filters and visible actions.
- API tests cover a lifecycle target body.
- Admin component tests cover filter switching, each forward action, pending cancellation, terminal read-only state, successful cache removal, and conflict retention.
- Order detail tests cover translated lifecycle event titles.

### End-to-end

- First run the existing customer/admin manual smoke baseline.
- Create or reuse a disposable real order, confirm it, advance it to returned through the admin UI where browser control permits, and verify the customer timeline.
- Clean disposable sessions and orders and query the database to prove cleanup.
- If native date injection remains unavailable, state exactly which creation step used HTTP while keeping subsequent admin/customer checks in the browser.

## Acceptance Criteria

1. Only the state-machine edges in this document can commit.
2. Every committed transition creates exactly one matching event with the admin actor.
3. Invalid transitions do not change status or event count.
4. Inventory reservation behavior remains unchanged except that returned orders are already excluded.
5. Admin can inspect every status and sees only legal controls.
6. Customer sees translated lifecycle status and timeline events.
7. Frontend tests, lint, typecheck, build, and production audit pass.
8. Backend fast tests, PostgreSQL integration tests, build, and production audit pass.
9. The unique `HANDOFF.md` and canonical status/architecture/decision docs are updated at the milestone.
10. Any temporary branches are fast-forwarded into `main` and deleted before the safe pause.

## Documentation Lifecycle

This design is an execution artifact. It will be committed before implementation for traceability, then removed from the final working tree after its durable conclusions are merged into the canonical documents and unique handoff. Git history remains the archive.
