import { describe, expect, it, vi } from "vitest"

import { listPedalUnits } from "./api"
import type { PedalInventoryGroup } from "./inventory.types"

const groups: PedalInventoryGroup[] = [
  {
    pedalId: "1",
    brand: "EarthQuaker Devices",
    model: "Dispatch Master",
    isActive: true,
    units: [
      {
        id: "11",
        assetTag: "TB-P000001-U001",
        serialNumber: null,
        status: "available",
        createdAt: "2026-08-08T09:09:00.000Z",
        updatedAt: "2026-08-08T09:09:00.000Z",
      },
    ],
  },
]

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  })
}

describe("inventory api", () => {
  it("lists admin physical units from the dedicated endpoint", async () => {
    const signal = new AbortController().signal
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: groups }))

    await expect(
      listPedalUnits({ baseUrl: "http://tonebox.test", fetcher, signal })
    ).resolves.toEqual(groups)
    expect(fetcher).toHaveBeenCalledWith(
      "http://tonebox.test/admin/pedal-units",
      {
        credentials: "include",
        signal,
      }
    )
  })
})
