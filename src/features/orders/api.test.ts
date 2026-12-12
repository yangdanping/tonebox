import { describe, expect, it, vi } from "vitest"

import {
  createOrder,
  getOrder,
  listAdminOrders,
  listOrders,
  transitionOrder,
} from "./api"
import type { CreateOrderInput, OrderDetail } from "./orders.types"

const input: CreateOrderInput = {
  pedalId: "1",
  rentalStartDate: "2026-08-06",
  rentalEndDate: "2026-08-08",
  shippingName: "Neo",
  shippingPhone: "13800138000",
  shippingAddress: "上海市静安区测试路 1 号",
}

const order = {
  id: "10",
  status: "pending",
} as OrderDetail

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    headers: new Headers({ "Content-Type": "application/json" }),
  })
}

describe("orders api", () => {
  it("creates an order with JSON", async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: order }))

    await expect(
      createOrder(input, { baseUrl: "http://tonebox.test", fetcher })
    ).resolves.toEqual(order)
    expect(fetcher).toHaveBeenCalledWith("http://tonebox.test/orders", {
      body: JSON.stringify(input),
      credentials: "include",
      headers: new Headers({ "Content-Type": "application/json" }),
      method: "POST",
    })
  })

  it("lists and loads customer orders", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: [order] }))
      .mockResolvedValueOnce(jsonResponse({ data: order }))

    await expect(
      listOrders({ baseUrl: "http://tonebox.test", fetcher })
    ).resolves.toEqual([order])
    await expect(
      getOrder("10", { baseUrl: "http://tonebox.test", fetcher })
    ).resolves.toEqual(order)
    expect(fetcher).toHaveBeenNthCalledWith(1, "http://tonebox.test/orders", {
      credentials: "include",
    })
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      "http://tonebox.test/orders/10",
      { credentials: "include" }
    )
  })

  it("lists an admin queue and submits a fulfillment transition", async () => {
    const packing = { ...order, status: "packing" } as OrderDetail
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ data: [order] }))
      .mockResolvedValueOnce(jsonResponse({ data: packing }))

    await expect(
      listAdminOrders("pending", {
        baseUrl: "http://tonebox.test",
        fetcher,
      })
    ).resolves.toEqual([order])
    await expect(
      transitionOrder("10", "packing", {
        baseUrl: "http://tonebox.test",
        fetcher,
      })
    ).resolves.toEqual(packing)

    expect(fetcher).toHaveBeenNthCalledWith(
      1,
      "http://tonebox.test/admin/orders?status=pending",
      { credentials: "include" }
    )
    expect(fetcher).toHaveBeenNthCalledWith(
      2,
      "http://tonebox.test/admin/orders/10/status",
      {
        body: JSON.stringify({ status: "packing" }),
        credentials: "include",
        headers: new Headers({ "Content-Type": "application/json" }),
        method: "PATCH",
      }
    )
  })
})
