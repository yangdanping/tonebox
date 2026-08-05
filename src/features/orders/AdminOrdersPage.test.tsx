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
import type { OrderDetail } from "./orders.types"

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

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <AdminOrdersPage accountNavigation={null} onNavigate={vi.fn()} />
      </LocaleProvider>
    </QueryClientProvider>
  )
}

describe("admin orders page", () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(listAdminOrders).mockResolvedValue([order])
    vi.mocked(transitionOrder).mockImplementation(async (_id, status) => ({
      ...order,
      status,
    }))
  })

  it("shows the pending decision context and confirms an order", async () => {
    renderPage()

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
    expect(await screen.findByText("订单已确认")).toBeInTheDocument()
    expect(screen.queryByText("13800138000")).not.toBeInTheDocument()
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
