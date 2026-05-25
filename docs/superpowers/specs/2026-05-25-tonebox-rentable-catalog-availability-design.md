# ToneBox Rentable Catalog Availability Design

Date: 2026-05-25

## Context

ToneBox is currently a usable catalog slice: the frontend reads real pedal data from the backend, lists pedals, supports filters, shows detail pages, and has default Chinese i18n with English selected by URL query.

The next product decision is catalog scope. We will not try to model the full BOSS Compact Pedals line yet. The public catalog experience should focus on the current rentable inventory, while keeping the data and API behavior compatible with future broader catalog coverage.

## Decision

Use the "rentable list, visible detail" rule:

- The catalog list shows currently rentable inventory by default.
- A pedal detail page remains viewable for an active pedal even when its stock is zero.
- Out-of-stock pedals are not treated as deleted or missing.
- Out-of-stock details clearly show "out of stock" / "暂无库存".

This keeps the browsing surface operationally focused without breaking direct links or future reminder flows.

## API Contract

The existing API shape remains mostly unchanged.

- `GET /pedals?availableOnly=true` returns active pedals with `stockCount > 0`.
- `GET /pedals?availableOnly=false` or no `availableOnly` may return all active pedals.
- `GET /pedals/:id` returns an active pedal regardless of `stockCount`.
- `GET /pedals/:id` returns 404 only when the pedal is missing or inactive.

No new schema field is required for this step. The frontend can infer availability from `stockCount`.

## Frontend Behavior

Catalog page:

- Always send `availableOnly=true` for catalog list requests.
- Do not provide a visible catalog control for including out-of-stock pedals in this phase.
- The list count and empty state refer only to currently rentable inventory.

Detail page:

- Continue fetching by id without an availability filter.
- Show stock as `{count} 件可租` when `stockCount > 0`.
- Show `暂无库存` when `stockCount === 0`.
- Keep the page otherwise readable so direct links remain useful.

## i18n

Add or reuse translation keys for availability copy:

- Chinese: `{count} 件可租`, `暂无库存`
- English: `{count} available`, `out of stock`

Longer product descriptions remain outside this specific change. Locale-aware catalog data can be designed later when backend product copy expands.

## Tests

Frontend:

- Catalog tests should cover that list requests send `availableOnly=true`.
- Catalog tests should cover that there is no visible control for including out-of-stock pedals.
- Detail tests should cover `stockCount === 0` rendering the out-of-stock label.

Backend:

- Route/repository tests should make explicit that `GET /pedals/:id` does not apply the stock filter.
- Existing list filtering tests should continue to cover `availableOnly=true`.

## Out Of Scope

- Full BOSS Compact Pedals catalog import.
- Auth, checkout, orders, and rental reservation flows.
- Arrival reminders or waitlists.
- New audio asset licensing model.
- Backend translation tables or locale-specific product descriptions.
