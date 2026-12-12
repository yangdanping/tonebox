// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ApiError } from "@/api/http"
import { getPedalAvailability } from "@/features/pedals/api"
import type { Pedal } from "@/features/pedals/pedals.types"
import { LocaleContext } from "@/i18n/LocaleContext"
import { LocaleProvider } from "@/i18n/LocaleProvider"
import { translate, type Locale } from "@/i18n/translation"

import { OrderDetailPage } from "./OrderDetailPage"
import { OrdersPage } from "./OrdersPage"
import { RentalRequestForm } from "./RentalRequestForm"
import { createOrder, getOrder, listOrders } from "./api"
import type { OrderDetail } from "./orders.types"

vi.mock("@/features/pedals/api", () => ({ getPedalAvailability: vi.fn() }))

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

function renderWithClient(ui: React.ReactElement, locale?: Locale) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })
  const localizedUi = locale ? (
    <LocaleContext.Provider
      value={{
        locale,
        t: (key, params, fallback) => translate(locale, key, params, fallback),
      }}
    >
      {ui}
    </LocaleContext.Provider>
  ) : (
    <LocaleProvider>{ui}</LocaleProvider>
  )

  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        {localizedUi}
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
    vi.mocked(getPedalAvailability).mockResolvedValue({ availableCount: 2 })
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

  it("only checks valid dates and refreshes availability when the period changes", async () => {
    renderWithClient(
      <RentalRequestForm
        onNavigate={vi.fn()}
        pedal={pedal}
        today="2026-08-05"
      />
    )
    expect(getPedalAvailability).not.toHaveBeenCalled()
    fillValidRequest()
    expect(await screen.findByText("所选租期可租 2 件")).toBeInTheDocument()
    expect(getPedalAvailability).toHaveBeenCalledTimes(1)
    vi.mocked(getPedalAvailability).mockResolvedValueOnce({ availableCount: 0 })
    fireEvent.change(screen.getByLabelText("结束日期"), {
      target: { value: "2026-08-09" },
    })
    expect(
      await screen.findByText("所选租期暂无空闲器材，建议更换日期。")
    ).toBeInTheDocument()
    expect(getPedalAvailability).toHaveBeenLastCalledWith(
      "1",
      "2026-08-06",
      "2026-08-09",
      expect.anything()
    )
    fireEvent.change(screen.getByLabelText("结束日期"), {
      target: { value: "2026-08-05" },
    })
    expect(screen.queryByText(/所选租期/)).not.toBeInTheDocument()
    expect(getPedalAvailability).toHaveBeenCalledTimes(2)
  })

  it("keeps rental requests available when the estimate fails", async () => {
    vi.mocked(getPedalAvailability).mockRejectedValueOnce(new Error("offline"))
    renderWithClient(
      <RentalRequestForm
        onNavigate={vi.fn()}
        pedal={pedal}
        today="2026-08-05"
      />
    )
    fillValidRequest()
    expect(
      await screen.findByText("暂时无法查询该租期的库存，仍可提交申请。")
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "提交租赁申请" }))
    await waitFor(() => expect(createOrder).toHaveBeenCalledOnce())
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
    expect(screen.queryByText("已分配单件")).not.toBeInTheDocument()
    expect(screen.queryByText("内部资产标签")).not.toBeInTheDocument()
  })

  it("shows the latest event first without changing the shared event history", async () => {
    const events = [
      order.events[0],
      {
        id: "2",
        type: "order_confirmed",
        title: "Rental request confirmed",
        description: "",
        createdAt: "2026-08-05T09:00:00.000Z",
      },
      {
        id: "3",
        type: "order_returned",
        title: "Order returned",
        description: "",
        createdAt: "2026-08-05T09:00:00.000Z",
      },
    ]
    Object.freeze(events)
    vi.mocked(getOrder).mockResolvedValue({
      ...order,
      status: "returned",
      events,
    })

    renderWithClient(
      <OrderDetailPage accountNavigation={null} id="10" onNavigate={vi.fn()} />
    )

    await screen.findByRole("heading", { name: "订单时间线" })
    const entries = within(screen.getByRole("list")).getAllByRole("listitem")
    expect(
      entries.map((entry) => entry.querySelector("p")?.textContent)
    ).toEqual(["订单已归还", "租赁申请已确认", "租赁申请已提交"])
    expect(within(entries[0]).getByText("最新进展")).toBeInTheDocument()
    expect(screen.getByText("最新在上")).toBeInTheDocument()
    expect(events.map((event) => event.id)).toEqual(["1", "2", "3"])
  })

  it("hides a cached allocation from the renter view", async () => {
    vi.mocked(getOrder).mockResolvedValue({
      ...order,
      allocatedUnit: { assetTag: "TB-PRIVATE", serialNumber: null },
    })
    renderWithClient(
      <OrderDetailPage accountNavigation={null} id="10" onNavigate={vi.fn()} />
    )
    await screen.findByRole("heading", { name: "Dispatch Master" })
    expect(screen.queryByText("TB-PRIVATE")).not.toBeInTheDocument()
  })

  it("renders allocated unit details when the admin API includes them", async () => {
    vi.mocked(getOrder).mockResolvedValue({
      ...order,
      status: "confirmed",
      allocatedUnit: {
        assetTag: "TB-P000001-U001",
        serialNumber: null,
      },
    })

    renderWithClient(
      <OrderDetailPage
        isAdmin
        accountNavigation={null}
        id="10"
        onNavigate={vi.fn()}
      />
    )

    expect(await screen.findByText("已分配单件")).toBeInTheDocument()
    expect(screen.getByText("TB-P000001-U001")).toBeInTheDocument()
    expect(screen.getByText("未录入厂家序列号")).toBeInTheDocument()
  })

  it.each([
    ["zh-CN", ["订单备货中", "订单已发货", "订单已送达", "订单已归还"]],
    [
      "en-US",
      [
        "Order is being packed",
        "Order shipped",
        "Order delivered",
        "Order returned",
      ],
    ],
  ] as const)(
    "localizes fulfillment timeline events in %s",
    async (locale, expectedTitles) => {
      vi.mocked(getOrder).mockResolvedValue({
        ...order,
        status: "returned",
        events: [
          {
            id: "2",
            type: "order_packing",
            title: "Raw packing title",
            description: "",
            createdAt: "2026-08-05T06:00:00.000Z",
          },
          {
            id: "3",
            type: "order_shipped",
            title: "Raw shipped title",
            description: "",
            createdAt: "2026-08-05T07:00:00.000Z",
          },
          {
            id: "4",
            type: "order_delivered",
            title: "Raw delivered title",
            description: "",
            createdAt: "2026-08-05T08:00:00.000Z",
          },
          {
            id: "5",
            type: "order_returned",
            title: "Raw returned title",
            description: "",
            createdAt: "2026-08-05T09:00:00.000Z",
          },
        ],
      })

      renderWithClient(
        <OrderDetailPage
          accountNavigation={null}
          id="10"
          onNavigate={vi.fn()}
        />,
        locale
      )

      for (const title of expectedTitles) {
        expect(await screen.findByText(title)).toBeInTheDocument()
      }
    }
  )

  it("returns operators to the correct queue even before a unit is allocated", async () => {
    vi.mocked(getOrder).mockResolvedValue({ ...order, status: "cancelled" })
    renderWithClient(
      <OrderDetailPage
        isAdmin
        accountNavigation={null}
        id="10"
        onNavigate={vi.fn()}
      />
    )
    await screen.findByRole("heading", { name: "Dispatch Master" })
    expect(screen.getByRole("link", { name: "返回订单管理" })).toHaveAttribute(
      "href",
      "/admin/orders?status=cancelled"
    )
    expect(
      screen.queryByText("运营确认后将按以下信息安排寄送。")
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByRole("complementary")).queryByText("¥600.00")
    ).not.toBeInTheDocument()
    expect(screen.getByText("¥600.00")).toBeInTheDocument()
  })

  it("focuses the first invalid field and withholds a quote for past dates", () => {
    renderWithClient(
      <RentalRequestForm
        pedal={pedal}
        today="2026-08-07"
        onNavigate={vi.fn()}
      />
    )
    fillValidRequest()
    const start = screen.getByLabelText("开始日期")
    fireEvent.click(screen.getByRole("button", { name: "提交租赁申请" }))
    expect(start).toHaveFocus()
    expect(start).toHaveAccessibleDescription("开始日期不能早于今天")
    expect(screen.queryByText("¥735.00")).not.toBeInTheDocument()
    expect(createOrder).not.toHaveBeenCalled()
  })
})
