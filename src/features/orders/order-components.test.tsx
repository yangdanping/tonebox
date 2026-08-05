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
import type { Pedal } from "@/features/pedals/pedals.types"

import { OrderDetailPage } from "./OrderDetailPage"
import { OrdersPage } from "./OrdersPage"
import { RentalRequestForm } from "./RentalRequestForm"
import { createOrder, getOrder, listOrders } from "./api"
import type { OrderDetail } from "./orders.types"

vi.mock("./api", () => ({
  createOrder: vi.fn(),
  getOrder: vi.fn(),
  listOrders: vi.fn(),
}))

const pedal: Pedal = {
  id: "1",
  slug: "earthquaker-dispatch-master",
  brand: "EarthQuaker Devices",
  model: "Dispatch Master",
  description: "Delay and reverb.",
  dailyRate: "45.00",
  depositAmount: "600.00",
  stockCount: 2,
  imageUrl: null,
  imageAlt: "Dispatch Master",
  assetSource: "pending",
  imageCredit: null,
  imageLicense: null,
  imageLicenseUrl: null,
  imageSourceUrl: null,
  audioPreset: {},
  visualConfig: {},
  isActive: true,
  type: { id: "2", slug: "delay", name: "Delay" },
  toneTags: [],
}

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
  events: [
    {
      id: "1",
      type: "order_created",
      title: "Rental request submitted",
      description: "",
      createdAt: "2026-08-05T05:00:00.000Z",
    },
  ],
}

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <LocaleProvider>{ui}</LocaleProvider>
      </QueryClientProvider>
    ),
  }
}

function fillValidRequest() {
  fireEvent.change(screen.getByLabelText("开始日期"), {
    target: { value: "2026-08-06" },
  })
  fireEvent.change(screen.getByLabelText("结束日期"), {
    target: { value: "2026-08-08" },
  })
  fireEvent.change(screen.getByLabelText("收件人"), {
    target: { value: "Neo" },
  })
  fireEvent.change(screen.getByLabelText("手机号"), {
    target: { value: "13800138000" },
  })
  fireEvent.change(screen.getByLabelText("邮寄地址"), {
    target: { value: "上海市静安区测试路 1 号" },
  })
}

describe("customer order components", () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createOrder).mockResolvedValue(order)
    vi.mocked(listOrders).mockResolvedValue([order])
    vi.mocked(getOrder).mockResolvedValue(order)
  })

  it("previews inclusive days and exact rental amounts", () => {
    renderWithClient(
      <RentalRequestForm
        onNavigate={vi.fn()}
        pedal={pedal}
        today="2026-08-05"
      />
    )

    fillValidRequest()

    expect(screen.getByText("3 天")).toBeInTheDocument()
    expect(screen.getByText("¥135.00")).toBeInTheDocument()
    expect(screen.getByText("¥735.00")).toBeInTheDocument()
  })

  it("submits to the server and opens the created order", async () => {
    const onNavigate = vi.fn()
    const { queryClient } = renderWithClient(
      <RentalRequestForm
        onNavigate={onNavigate}
        pedal={pedal}
        today="2026-08-05"
      />
    )

    fillValidRequest()
    fireEvent.click(screen.getByRole("button", { name: "提交租赁申请" }))

    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith("/orders/10"))
    expect(createOrder).toHaveBeenCalledWith({
      pedalId: "1",
      rentalStartDate: "2026-08-06",
      rentalEndDate: "2026-08-08",
      shippingName: "Neo",
      shippingPhone: "13800138000",
      shippingAddress: "上海市静安区测试路 1 号",
    })
    expect(queryClient.getQueryData(["orders", "detail", "10"])).toEqual(order)
  })

  it("keeps the request fields when the server rejects availability", async () => {
    vi.mocked(createOrder).mockRejectedValue(
      new ApiError({
        code: "PEDAL_UNAVAILABLE",
        message: "Pedal is not available",
        status: 409,
      })
    )
    renderWithClient(
      <RentalRequestForm
        onNavigate={vi.fn()}
        pedal={pedal}
        today="2026-08-05"
      />
    )

    fillValidRequest()
    fireEvent.click(screen.getByRole("button", { name: "提交租赁申请" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "这个型号当前无法提交租赁申请"
    )
    expect(screen.getByLabelText("手机号")).toHaveValue("13800138000")
    expect(screen.getByLabelText("邮寄地址")).toHaveValue(
      "上海市静安区测试路 1 号"
    )
  })

  it("renders the customer order list and navigates to detail", async () => {
    const onNavigate = vi.fn()
    renderWithClient(
      <OrdersPage accountNavigation={null} onNavigate={onNavigate} />
    )

    fireEvent.click(
      await screen.findByRole("link", { name: /Dispatch Master/ })
    )

    expect(onNavigate).toHaveBeenCalledWith("/orders/10")
    expect(screen.getByText("等待确认")).toBeInTheDocument()
  })

  it("renders order amounts, shipping information, and timeline", async () => {
    renderWithClient(
      <OrderDetailPage accountNavigation={null} id="10" onNavigate={vi.fn()} />
    )

    expect(
      await screen.findByRole("heading", { name: "Dispatch Master" })
    ).toBeInTheDocument()
    expect(screen.getByText("¥735.00")).toBeInTheDocument()
    expect(screen.getByText("13800138000")).toBeInTheDocument()
    expect(screen.getByText("租赁申请已提交")).toBeInTheDocument()
  })
})
