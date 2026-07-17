import { describe, expect, it, vi } from "vitest"

import { listPedals } from "./api"
import {
  catalogFiltersQueryOptions,
  pedalDetailQueryOptions,
  pedalKeys,
  pedalsListQueryOptions,
} from "./queries"

vi.mock("./api", () => ({
  getCatalogFilters: vi.fn().mockResolvedValue({ toneTags: [], pedalTypes: [] }),
  getPedal: vi.fn().mockResolvedValue(null),
  listPedals: vi.fn().mockResolvedValue([]),
}))

describe("pedal query options", () => {
  it("uses stable keys with trimmed list filters", () => {
    expect(
      pedalKeys.list({
        type: "delay",
        toneTag: "wash",
        q: "  ambient trails  ",
        availableOnly: true,
      })
    ).toEqual([
      "pedals",
      "list",
      {
        type: "delay",
        toneTag: "wash",
        q: "ambient trails",
        availableOnly: true,
      },
    ])
    expect(pedalKeys.detail("4")).toEqual(["pedals", "detail", "4"])
    expect(pedalKeys.filters()).toEqual(["pedals", "filters"])
  })

  it("passes normalized filters and abort signal to the list api", async () => {
    const abortController = new AbortController()
    const options = pedalsListQueryOptions({
      type: "delay",
      q: "  ambient trails  ",
    })

    await options.queryFn!({
      signal: abortController.signal,
    } as never)

    expect(listPedals).toHaveBeenCalledWith(
      {
        type: "delay",
        toneTag: undefined,
        q: "ambient trails",
        availableOnly: true,
      },
      { signal: abortController.signal }
    )
  })

  it("sets freshness defaults for catalog data", () => {
    expect(pedalsListQueryOptions({}).staleTime).toBe(30_000)
    expect(pedalDetailQueryOptions("1").staleTime).toBe(30_000)
    expect(catalogFiltersQueryOptions().staleTime).toBe(300_000)
  })
})
