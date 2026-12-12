import { describe, expect, it, vi } from "vitest"

import {
  getCatalogFilters,
  getPedal,
  getPedalAvailability,
  listPedals,
} from "./api"
import type { Pedal, PedalType, ToneTag } from "./pedals.types"

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    ...init,
  })
}

describe("pedals api", () => {
  it("requests the root catalog endpoint without an api prefix", async () => {
    const pedal: Pedal = {
      id: "1",
      slug: "earthquaker-dispatch-master",
      brand: "EarthQuaker Devices",
      model: "Dispatch Master",
      description: "Delay and reverb voice.",
      dailyRate: "45.00",
      depositAmount: "600.00",
      stockCount: 2,
      imageUrl: null,
      imageAlt: "Dispatch Master pedal",
      assetSource: "pending",
      imageCredit: null,
      imageLicense: null,
      imageLicenseUrl: null,
      imageSourceUrl: null,
      visualConfig: { accentColor: "#7187ff" },
      isActive: true,
      type: { id: "2", slug: "delay", name: "Delay" },
      toneTags: [{ id: "7", slug: "wash", name: "Wash", color: "#818cf8" }],
    }
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: [pedal] }))

    const pedals = await listPedals(
      {
        type: "delay",
        toneTag: "wash",
        q: "ambient trails",
        availableOnly: true,
      },
      { baseUrl: "http://tonebox.test", fetcher }
    )

    expect(fetcher).toHaveBeenCalledWith(
      "http://tonebox.test/pedals?type=delay&toneTag=wash&q=ambient+trails&availableOnly=true",
      { credentials: "include" }
    )
    expect(pedals).toEqual([pedal])
  })

  it("requests availability for a closed date range and forwards cancellation", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: { availableCount: 0 } }))
    const { signal } = new AbortController()
    const result = await getPedalAvailability("1", "2027-01-12", "2027-01-12", {
      baseUrl: "http://tonebox.test",
      fetcher,
      signal,
    })
    expect(fetcher).toHaveBeenCalledWith(
      "http://tonebox.test/pedals/1/availability?rentalStartDate=2027-01-12&rentalEndDate=2027-01-12",
      { credentials: "include", signal }
    )
    expect(result).toEqual({ availableCount: 0 })
  })

  it("requests a single pedal by id without an api prefix", async () => {
    const pedal: Pedal = {
      id: "1",
      slug: "earthquaker-dispatch-master",
      brand: "EarthQuaker Devices",
      model: "Dispatch Master",
      description: "Delay and reverb voice.",
      dailyRate: "45.00",
      depositAmount: "600.00",
      stockCount: 2,
      imageUrl: null,
      imageAlt: "Dispatch Master pedal",
      assetSource: "pending",
      imageCredit: null,
      imageLicense: null,
      imageLicenseUrl: null,
      imageSourceUrl: null,
      visualConfig: { accentColor: "#7187ff" },
      isActive: true,
      type: { id: "2", slug: "delay", name: "Delay" },
      toneTags: [{ id: "7", slug: "wash", name: "Wash", color: "#818cf8" }],
    }
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: pedal }))

    const detail = await getPedal("1", {
      baseUrl: "http://tonebox.test/",
      fetcher,
    })

    expect(fetcher).toHaveBeenCalledWith("http://tonebox.test/pedals/1", {
      credentials: "include",
    })
    expect(detail).toEqual(pedal)
  })

  it("loads tone tags and pedal types in parallel", async () => {
    const toneTags: ToneTag[] = [
      { id: "1", slug: "warm", name: "Warm", color: "#f59e0b" },
    ]
    const pedalTypes: PedalType[] = [{ id: "2", slug: "delay", name: "Delay" }]
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: toneTags }))
      .mockResolvedValueOnce(jsonResponse({ data: pedalTypes }))

    const filters = await getCatalogFilters({
      baseUrl: "http://tonebox.test/",
      fetcher,
    })

    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      "http://tonebox.test/tone-tags",
      { credentials: "include" }
    )
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      "http://tonebox.test/pedal-types",
      { credentials: "include" }
    )
    expect(filters).toEqual({ toneTags, pedalTypes })
  })

  it("throws a readable error when the server returns an error payload", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        jsonResponse(
          { error: { code: "NOT_FOUND", message: "Not found", details: {} } },
          { status: 404 }
        )
      )

    await expect(
      listPedals({}, { baseUrl: "http://tonebox.test", fetcher })
    ).rejects.toThrow("Not found")
  })

  it("throws a readable error when the api base url is missing", async () => {
    const fetcher = vi.fn()

    await expect(listPedals({}, { baseUrl: "", fetcher })).rejects.toThrow(
      "VITE_API_BASE_URL"
    )
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("throws a readable error when an error response is not json", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response("<html>Server error</html>", {
        status: 500,
        headers: { "Content-Type": "text/html" },
      })
    )

    await expect(
      listPedals({}, { baseUrl: "http://tonebox.test", fetcher })
    ).rejects.toThrow("Request failed: 500")
  })
})
