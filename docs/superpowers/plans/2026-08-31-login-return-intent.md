# Login Return Intent Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve a renter's selected pedal and URL state across both production and development login while rejecting unsafe, unknown, or role-incompatible return targets.

**Architecture:** Add a pure auth-domain destination resolver that parses a candidate against the current origin, validates it with the existing app router, and applies the current role-access matrix. Both login mutations will call this resolver with the server-returned role; focused unit tests cover policy, component tests cover both login modes, and one App integration test covers the full detail-to-login-to-detail journey.

**Tech Stack:** React 19, TypeScript 6, TanStack Query 5, Vite 8, Vitest 4, Testing Library, pnpm.

## Global Constraints

- Scope is Plan A only: login intent continuity; do not add payment, cancellation, rental-review, or unrelated visual changes.
- A customer fallback is `/orders`; an admin fallback is `/admin/orders`.
- Preserve valid targets as normalized `pathname + search`, including `lang` and catalog filters; discard hash fragments.
- Trust the role returned by the login API, not the development-role button that was clicked.
- Accept only same-origin, known application routes compatible with the returned role.
- Public catalog and pedal-detail routes accept both roles; `/orders` accepts customers; `/admin/orders` and `/admin/inventory` accept admins; `/orders/:id` accepts both authenticated roles under the existing router contract.
- Reject `/login`, unknown/not-found routes, invalid IDs, relative or absolute external targets, protocol-relative targets, and backslash authority-confusion targets.
- Preserve modified-click link behavior and do not create an order or mutate inventory during verification.
- Follow test-driven development: observe each new regression test fail for the expected reason before production code is changed.

| Returned role | Requested target | Resolver result |
| --- | --- | --- |
| customer | `/` | `/` |
| admin | `/pedals/2` | `/pedals/2` |
| customer | `/orders` | `/orders` |
| admin | `/admin/orders` | `/admin/orders` |
| admin | `/admin/inventory` | `/admin/inventory` |
| customer | `/admin/inventory` | `/orders` fallback |

---

### Task 1: Auth-domain post-login destination policy

**Files:**
- Create: `src/features/auth/post-login-navigation.ts`
- Create: `src/features/auth/post-login-navigation.test.ts`

**Interfaces:**
- Consumes: `resolveAppRoute(pathname: string): AppRoute` and `AuthRole`.
- Produces: `resolvePostLoginDestination(returnTo: string | null, role: AuthRole, origin: string): string`.

- [ ] **Step 1: Write the failing policy tests**

```ts
import { describe, expect, it } from "vitest"

import { resolvePostLoginDestination } from "./post-login-navigation"

const origin = "https://tonebox.test"

describe("resolvePostLoginDestination", () => {
  it.each([
    ["customer", "/pedals/2?lang=en-US#request", "/pedals/2?lang=en-US"],
    ["admin", "/?type=delay&lang=en-US", "/?type=delay&lang=en-US"],
    ["customer", "/orders/42", "/orders/42"],
    ["admin", "/orders/42", "/orders/42"],
  ] as const)("keeps a valid %s target", (role, returnTo, expected) => {
    expect(resolvePostLoginDestination(returnTo, role, origin)).toBe(expected)
  })

  it.each([
    ["customer", null, "/orders"],
    ["admin", null, "/admin/orders"],
    ["customer", "/admin/orders", "/orders"],
    ["admin", "/orders", "/admin/orders"],
    ["customer", "//evil.test", "/orders"],
    ["customer", "/\\evil.test", "/orders"],
    ["customer", "https://evil.test/pedals/2", "/orders"],
    ["customer", "pedals/2", "/orders"],
    ["customer", "/login", "/orders"],
    ["customer", "/unknown", "/orders"],
    ["customer", "/pedals/0", "/orders"],
  ] as const)("falls back for %s target %s", (role, returnTo, expected) => {
    expect(resolvePostLoginDestination(returnTo, role, origin)).toBe(expected)
  })
})
```

- [ ] **Step 2: Run the policy test and verify RED**

Run: `pnpm test src/features/auth/post-login-navigation.test.ts`

Expected: FAIL because `./post-login-navigation` does not exist.

- [ ] **Step 3: Implement the minimal role-aware resolver**

```ts
import { resolveAppRoute, type AppRoute } from "@/app-routes"

import type { AuthRole } from "./auth.types"

const ROLE_WORKSPACE: Record<AuthRole, string> = {
  admin: "/admin/orders",
  customer: "/orders",
}

function canAccessRoute(role: AuthRole, route: AppRoute) {
  switch (route.name) {
    case "catalog":
    case "pedal-detail":
    case "order-detail":
      return true
    case "orders":
      return role === "customer"
    case "admin-orders":
    case "admin-inventory":
      return role === "admin"
    case "login":
    case "not-found":
      return false
  }
}

export function resolvePostLoginDestination(
  returnTo: string | null,
  role: AuthRole,
  origin: string
) {
  const fallback = ROLE_WORKSPACE[role]

  if (
    !returnTo?.startsWith("/") ||
    returnTo.startsWith("//") ||
    returnTo.includes("\\")
  ) {
    return fallback
  }

  try {
    const target = new URL(returnTo, origin)
    const route = resolveAppRoute(target.pathname)

    if (target.origin !== origin || !canAccessRoute(role, route)) {
      return fallback
    }

    return `${target.pathname}${target.search}`
  } catch {
    return fallback
  }
}
```

- [ ] **Step 4: Run the policy test and verify GREEN**

Run: `pnpm test src/features/auth/post-login-navigation.test.ts`

Expected: the new policy test file passes with no warnings.

### Task 2: Make production and development login share the policy

**Files:**
- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/features/auth/auth-components.test.tsx`
- Modify: `src/App.test.tsx`

**Interfaces:**
- Consumes: `resolvePostLoginDestination(returnTo, role, origin)` from Task 1.
- Produces: identical post-login navigation behavior for credential and development login.

- [ ] **Step 1: Replace the test that codifies the bug with a failing continuity test**

Update the development-login table so the direct-login cases have no `returnTo` and still assert role workspace fallbacks. Add this test before changing `LoginPage.tsx`:

```ts
it("returns a development renter to the selected pedal with query state", async () => {
  const onNavigate = vi.fn()
  window.history.replaceState(
    null,
    "",
    "/login?returnTo=%2Fpedals%2F2%3Flang%3Den-US"
  )
  renderWithClient(<LoginPage onNavigate={onNavigate} />)

  fireEvent.click(screen.getByRole("button", { name: "以租客身份进入" }))

  await waitFor(() => {
    expect(onNavigate).toHaveBeenCalledWith("/pedals/2?lang=en-US")
  })
})
```

Also change the external production target expectation from `/` to the returned customer's fallback `/orders`, and add role-incompatible cases for customer/admin.

Add a development-login case where the customer button is clicked but `devLogin` resolves to the admin user; with `returnTo=/orders`, assert navigation to `/admin/orders`. This proves navigation trusts `user.role` from the API rather than the selected button.

```ts
it("uses the authenticated role returned by development login", async () => {
  vi.mocked(devLogin).mockResolvedValue(admin)
  const onNavigate = vi.fn()
  window.history.replaceState(null, "", "/login?returnTo=%2Forders")
  renderWithClient(<LoginPage onNavigate={onNavigate} />)

  fireEvent.click(
    screen.getByRole("button", { name: "以租客身份进入" })
  )

  await waitFor(() => {
    expect(onNavigate).toHaveBeenCalledWith("/admin/orders")
  })
})
```

In `src/App.test.tsx`, import and mock `devLogin`, default it to the customer in `beforeEach`, then add the complete journey test:

```ts
import { devLogin, getCurrentUser } from "./features/auth/api"

vi.mock("./features/auth/api", () => ({
  devLogin: vi.fn(),
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

// Inside beforeEach:
vi.mocked(devLogin).mockResolvedValue(customer)
```

```ts
it("returns a renter to the selected pedal after development login", async () => {
  window.history.replaceState(null, "", "/pedals/1?lang=en-US")
  renderWithQueryClient(<App />)

  fireEvent.click(
    await screen.findByRole("link", { name: "Sign in to request rental" })
  )
  expect(window.location.pathname).toBe("/login")
  expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
    "/pedals/1?lang=en-US"
  )

  fireEvent.click(
    await screen.findByRole("button", { name: "Enter as renter" })
  )

  await waitFor(() => {
    expect(window.location.pathname).toBe("/pedals/1")
    expect(window.location.search).toBe("?lang=en-US")
  })
  expect(
    screen.getByRole("button", { name: "Submit rental request" })
  ).toBeInTheDocument()
})
```

- [ ] **Step 2: Run the auth component test and verify RED**

Run: `pnpm test src/features/auth/auth-components.test.tsx src/App.test.tsx`

Expected: FAIL in both regressions because development login still navigates to `/orders` instead of the selected pedal.

- [ ] **Step 3: Wire both login mutations to the shared resolver**

Remove `getSafeReturnTo` and add:

```ts
import { resolvePostLoginDestination } from "./post-login-navigation"

function getPostLoginDestination(role: AuthRole) {
  const returnTo = new URLSearchParams(window.location.search).get("returnTo")

  return resolvePostLoginDestination(returnTo, role, window.location.origin)
}
```

Then make both success callbacks cache the returned user and call:

```ts
onNavigate(getPostLoginDestination(user.role))
```

- [ ] **Step 4: Run auth policy and component tests and verify GREEN**

Run: `pnpm test src/features/auth/post-login-navigation.test.ts src/features/auth/auth-components.test.tsx src/App.test.tsx`

Expected: all three files pass with no warnings.

### Task 3: Verify and independently review the milestone

**Files:**
- Verify only: no additional source changes unless a quality gate or reviewer identifies a defect.

**Interfaces:**
- Consumes: Task 1 policy tests and Task 2 component/App regressions.
- Produces: fresh automated, browser, and independent-review evidence for the complete Plan A milestone.

- [ ] **Step 1: Run focused regression verification**

Run: `pnpm test src/features/auth/post-login-navigation.test.ts src/features/auth/auth-components.test.tsx src/App.test.tsx`

Expected: all focused files pass.

- [ ] **Step 2: Run the full automated quality gate**

Run, in order:

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

Expected: every command exits 0; the test count increases from the 154-test baseline.

- [ ] **Step 3: Run a real-browser smoke test without mutating business data**

Start the existing local frontend and backend if needed. In the app, visit `/pedals/2?lang=en-US`, click `Sign in to request`, choose the renter development identity, and verify the address returns to `/pedals/2?lang=en-US` with the rental form visible. Also verify a customer given an admin target and an unsafe target remains on the same origin and lands at `/orders`. Do not submit the rental form.

- [ ] **Step 4: Request an independent final review**

Provide the reviewer the complete diff and this plan. Resolve all Critical and Important findings, rerun the covering tests after any fix, and repeat review until both spec compliance and code quality are approved.
