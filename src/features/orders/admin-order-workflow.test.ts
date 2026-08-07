import { describe, expect, it } from "vitest"

import {
  ADMIN_ORDER_STATUSES,
  getAdminOrderTransitions,
} from "./admin-order-workflow"

describe("admin order workflow", () => {
  it("orders every fulfillment queue status", () => {
    expect(ADMIN_ORDER_STATUSES).toEqual([
      "pending",
      "confirmed",
      "packing",
      "shipped",
      "delivered",
      "returned",
      "cancelled",
    ])
  })

  it.each([
    ["pending", ["confirmed", "cancelled"]],
    ["confirmed", ["packing"]],
    ["packing", ["shipped"]],
    ["shipped", ["delivered"]],
    ["delivered", ["returned"]],
    ["returned", []],
    ["cancelled", []],
  ] as const)("shows only legal actions for %s", (status, targets) => {
    expect(getAdminOrderTransitions(status)).toEqual(targets)
  })
})
