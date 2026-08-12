import { describe, expect, it, vi } from "vitest"

import { listPedalUnits } from "./api"
import { adminInventoryQueryOptions, inventoryKeys } from "./queries"

vi.mock("./api", () => ({
  listPedalUnits: vi.fn().mockResolvedValue([]),
}))

describe("inventory query options", () => {
  it("uses a stable admin inventory key", () => {
    expect(inventoryKeys.list()).toEqual(["admin-inventory", "list"])
  })

  it("passes the abort signal and uses order-like freshness", async () => {
    const signal = new AbortController().signal
    const options = adminInventoryQueryOptions()

    await options.queryFn!({ signal } as never)

    expect(listPedalUnits).toHaveBeenCalledWith({ signal })
    expect(options.staleTime).toBe(10_000)
  })
})
