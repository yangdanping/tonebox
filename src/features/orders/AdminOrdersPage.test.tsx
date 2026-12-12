// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ApiError } from "@/api/http"
import { LocaleProvider } from "@/i18n/LocaleProvider"

import { AdminOrdersPage } from "./AdminOrdersPage"
import { listAdminOrders, transitionOrder } from "./api"
import { adminOrderKeys } from "./queries"
import type { OrderDetail, OrderStatus } from "./orders.types"

vi.mock("./api", () => ({
  listAdminOrders: vi.fn(),
  transitionOrder: vi.fn(),
}))

const order: OrderDetail = {
  id: "10",
  userId: "2",
  customerDisplayName: "Neo",
  status: "pending",
  rentalStartDate: "2026-08-06",
  rentalEndDate: "2026-08-08",
  rentalDays: 3,
  subtotalAmount: "135.00",
  depositAmount: "600.00",
  totalDueAmount: "735.00",
  shippingName: "Neo",
  shippingPhone: "13800138000",
  shippingAddress: "上海市静安区测试路 1 号",
  createdAt: "2026-08-05T05:00:00.000Z",
  updatedAt: "2026-08-05T05:00:00.000Z",
  item: {
    pedalId: "1",
    brand: "EarthQuaker Devices",
    model: "Dispatch Master",
    dailyRate: "45.00",
    depositAmount: "600.00",
    quantity: 1,
  },
  events: [],
}

let currentOrder = order

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

  const view = render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <AdminOrdersPage accountNavigation={null} onNavigate={vi.fn()} />
      </LocaleProvider>
    </QueryClientProvider>
  )

  return { queryClient, ...view }
}

describe("admin orders page", () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, "", "/admin/orders")
    currentOrder = order
    vi.mocked(listAdminOrders).mockImplementation(async (status) =>
      currentOrder.status === status ? [currentOrder] : []
    )
    vi.mocked(transitionOrder).mockImplementation(async (_id, status) => {
      currentOrder = { ...currentOrder, status }
      return currentOrder
    })
  })

  it("shows the pending decision context and confirms an order", async () => {
    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries")

    expect(
      await screen.findByRole("heading", { name: "订单管理" })
    ).toBeInTheDocument()
    expect(await screen.findByText("13800138000")).toBeInTheDocument()
    expect(screen.getAllByText("Neo")).toHaveLength(2)
    expect(screen.getByText("¥735.00")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "确认租赁" }))

    await waitFor(() =>
      expect(transitionOrder).toHaveBeenCalledWith("10", "confirmed")
    )
    expect(await screen.findByText("订单已更新为“已确认”")).toBeInTheDocument()
    expect(screen.queryByText("13800138000")).not.toBeInTheDocument()
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: adminOrderKeys.all,
    })
  })

  it.each([
    ["confirmed", "已确认", "开始备货", "packing"],
    ["packing", "备货中", "标记已发货", "shipped"],
    ["shipped", "已寄出", "标记已送达", "delivered"],
    ["delivered", "已送达", "确认已归还", "returned"],
  ] as const)(
    "moves a %s order through its only legal action",
    async (sourceStatus, filterLabel, actionLabel, targetStatus) => {
      currentOrder = { ...order, status: sourceStatus }
      vi.mocked(transitionOrder).mockImplementation(async (_id, status) => {
        currentOrder = { ...currentOrder, status }
        return currentOrder
      })
      renderPage()

      fireEvent.click(await screen.findByRole("button", { name: filterLabel }))
      fireEvent.click(await screen.findByRole("button", { name: actionLabel }))

      await waitFor(() =>
        expect(transitionOrder).toHaveBeenCalledWith("10", targetStatus)
      )
      expect(
        screen.queryByRole("button", { name: "取消申请" })
      ).not.toBeInTheDocument()
    }
  )

  it("shows the allocated physical unit in an admin queue", async () => {
    currentOrder = {
      ...order,
      status: "confirmed",
      allocatedUnit: {
        assetTag: "TB-P000001-U001",
        serialNumber: "DM-2026-001",
      },
    }
    renderPage()

    fireEvent.click(await screen.findByRole("button", { name: "已确认" }))

    expect(await screen.findByText("已分配单件")).toBeInTheDocument()
    expect(screen.getByText("TB-P000001-U001")).toBeInTheDocument()
    expect(screen.getByText("DM-2026-001")).toBeInTheDocument()
  })

  it.each([
    ["returned", "已归还"],
    ["cancelled", "已取消"],
  ] as const)(
    "shows no further action for a terminal %s order",
    async (status: OrderStatus, filterLabel) => {
      currentOrder = { ...order, status }
      renderPage()

      fireEvent.click(await screen.findByRole("button", { name: filterLabel }))

      const article = await screen.findByRole("article")
      expect(article).toHaveTextContent("订单 10")
      expect(article.querySelector("button")).toBeNull()
      expect(new URLSearchParams(window.location.search).get("status")).toBe(
        status
      )
      expect(transitionOrder).not.toHaveBeenCalled()
    }
  )

  it("restores a linked queue and clears stale feedback on status changes", async () => {
    window.history.replaceState(null, "", "/admin/orders?status=confirmed")
    currentOrder = { ...order, status: "confirmed" }
    renderPage()
    fireEvent.click(await screen.findByRole("button", { name: "开始备货" }))
    expect(await screen.findByRole("status")).toHaveTextContent("备货中")
    fireEvent.click(screen.getByRole("button", { name: "备货中" }))
    expect(await screen.findByRole("article")).toHaveTextContent("订单 10")
    expect(screen.queryByText("订单已更新为“备货中”")).not.toBeInTheDocument()
  })

  it("keeps the order visible when stock changed before confirmation", async () => {
    vi.mocked(transitionOrder).mockRejectedValue(
      new ApiError({
        code: "INSUFFICIENT_AVAILABILITY",
        message: "No inventory remains",
        status: 409,
      })
    )
    renderPage()

    fireEvent.click(await screen.findByRole("button", { name: "确认租赁" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "该租期的库存刚刚被其他订单占用"
    )
    expect(screen.getByText("13800138000")).toBeInTheDocument()
  })

  it("keeps the order visible when its lifecycle state changed", async () => {
    vi.mocked(transitionOrder).mockRejectedValue(
      new ApiError({
        code: "INVALID_ORDER_TRANSITION",
        message: "Order changed",
        status: 409,
      })
    )
    renderPage()

    fireEvent.click(await screen.findByRole("button", { name: "确认租赁" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "订单状态已变化，请刷新后重试"
    )
    expect(screen.getByText("13800138000")).toBeInTheDocument()
  })

  it("asks before cancelling a pending request", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true)
    renderPage()

    fireEvent.click(await screen.findByRole("button", { name: "取消申请" }))

    await waitFor(() =>
      expect(transitionOrder).toHaveBeenCalledWith("10", "cancelled")
    )
    expect(window.confirm).toHaveBeenCalledWith(
      "确定取消这笔租赁申请吗？此操作不能在当前流程中撤销。"
    )
  })
})
