import { describe, expect, it } from "vitest"

import { resolveAppRoute } from "./app-routes"

describe("resolveAppRoute", () => {
  it.each([
    ["/", { name: "catalog" }],
    ["/login", { name: "login" }],
    ["/orders", { name: "orders" }],
    ["/admin/orders", { name: "admin-orders" }],
    ["/admin/inventory", { name: "admin-inventory" }],
  ])("resolves static route %s", (path, route) => {
    expect(resolveAppRoute(path)).toEqual(route)
  })

  it("preserves valid PostgreSQL bigint ids as strings", () => {
    expect(resolveAppRoute("/pedals/9223372036854775807")).toEqual({
      name: "pedal-detail",
      id: "9223372036854775807",
    })
    expect(resolveAppRoute("/orders/42")).toEqual({
      name: "order-detail",
      id: "42",
    })
  })

  it.each([
    "/pedals/0",
    "/orders/0163",
    "/pedals/01",
    "/orders/" + "9".repeat(200),
    "/pedals/9223372036854775808",
    "/orders/not-a-number",
    "/orders/1/events",
    "/unknown",
  ])("resolves invalid or unknown path to not found: %s", (path) => {
    expect(resolveAppRoute(path)).toEqual({ name: "not-found" })
  })
})
