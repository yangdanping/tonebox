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

import { App } from "./App"
import { devLogin, getCurrentUser } from "./features/auth/api"
import type { AuthUser } from "./features/auth/auth.types"
import { listPedalUnits } from "./features/inventory/api"
import { listAdminOrders, listOrders } from "./features/orders/api"
import { getCatalogFilters, getPedal, listPedals } from "./features/pedals/api"
import type { Pedal } from "./features/pedals/pedals.types"

vi.mock("./features/pedals/api", () => ({
  getCatalogFilters: vi.fn(),
  getPedal: vi.fn(),
  listPedals: vi.fn(),
}))

vi.mock("./features/auth/api", () => ({
  devLogin: vi.fn(),
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

vi.mock("./features/orders/api", () => ({
  createOrder: vi.fn(),
  getOrder: vi.fn(),
  listAdminOrders: vi.fn(),
  listOrders: vi.fn(),
  transitionOrder: vi.fn(),
}))

vi.mock("./features/inventory/api", () => ({
  listPedalUnits: vi.fn(),
}))

const admin: AuthUser = {
  id: "1",
  username: "ydp",
  role: "admin",
  displayName: "YDP",
}

const customer: AuthUser = {
  id: "2",
  username: "neo",
  role: "customer",
  displayName: "Neo",
}

const dispatchMaster: Pedal = {
  id: "1",
  slug: "earthquaker-dispatch-master",
  brand: "EarthQuaker Devices",
  model: "Dispatch Master",
  description: "A compact delay and reverb voice for ambient trails.",
  dailyRate: "45.00",
  depositAmount: "600.00",
  stockCount: 2,
  imageUrl: null,
  imageAlt: "EarthQuaker Devices Dispatch Master pedal",
  assetSource: "pending",
  imageCredit: null,
  imageLicense: null,
  imageLicenseUrl: null,
  imageSourceUrl: null,
  audioPreset: { family: "delay" },
  visualConfig: { accentColor: "#7187ff" },
  isActive: true,
  type: { id: "2", slug: "delay", name: "Delay" },
  toneTags: [{ id: "7", slug: "wash", name: "Wash", color: "#818cf8" }],
}

const bossRv6: Pedal = {
  ...dispatchMaster,
  id: "6",
  slug: "boss-rv-6",
  brand: "Boss",
  model: "RV-6",
  description: "Compact reverb pedal.",
  imageUrl: null,
  imageAlt: "Boss RV-6 pedal",
  visualConfig: {},
  type: { id: "3", slug: "reverb", name: "Reverb" },
  toneTags: [{ id: "8", slug: "ambient", name: "Ambient", color: "#0f766e" }],
}

function renderWithQueryClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe("App catalog", () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getCatalogFilters).mockResolvedValue({
      toneTags: dispatchMaster.toneTags,
      pedalTypes: [dispatchMaster.type],
    })
    vi.mocked(getPedal).mockResolvedValue(dispatchMaster)
    vi.mocked(listPedals).mockResolvedValue([dispatchMaster])
    vi.mocked(getCurrentUser).mockResolvedValue(null)
    vi.mocked(devLogin).mockResolvedValue(customer)
    vi.mocked(listPedalUnits).mockResolvedValue([])
    vi.mocked(listAdminOrders).mockResolvedValue([])
    vi.mocked(listOrders).mockResolvedValue([])
    window.history.replaceState(null, "", "/")
  })

  it("rechecks the session when returning to a private page after sign-out elsewhere", async () => {
    window.history.replaceState(null, "", "/admin/inventory")
    vi.mocked(getCurrentUser).mockResolvedValueOnce(admin)
    renderWithQueryClient(<App />)
    await screen.findByRole("heading", { name: "单件库存" })
    fireEvent(document, new Event("visibilitychange", { bubbles: true }))
    await screen.findByRole("button", { name: "以运营人员身份进入" })
    expect(window.location.pathname).toBe("/login")
    expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
      "/admin/inventory"
    )
  })

  it("loads and renders the catalog", async () => {
    renderWithQueryClient(<App />)

    expect(screen.getByRole("link", { name: "跳到主要内容" })).toHaveAttribute(
      "href",
      "#main-content"
    )
    expect(document.querySelector("main")).toHaveAttribute("id", "main-content")
    expect(
      screen.getByRole("heading", { level: 1, name: "ToneBox" })
    ).toBeInTheDocument()
    expect(screen.queryByText("器材库")).not.toBeInTheDocument()
    expect(
      screen.queryByText("找到更接近你声音的效果器。")
    ).not.toBeInTheDocument()
    expect(
      await screen.findByRole("link", { name: "Dispatch Master" })
    ).toBeInTheDocument()
    expect(screen.getByText("EarthQuaker Devices")).toBeInTheDocument()
    expect(screen.getByText("¥45.00")).toBeInTheDocument()
    expect(screen.getByText("日租")).toBeInTheDocument()
    expect(screen.getByText("2 件可租")).toBeInTheDocument()
  })

  it("uses the URL locale for English without a visible switcher", async () => {
    window.history.replaceState(null, "", "/?lang=en-US")

    renderWithQueryClient(<App />)

    expect(
      screen.getByRole("heading", { level: 1, name: "ToneBox" })
    ).toBeInTheDocument()
    expect(screen.queryByText("Catalog")).not.toBeInTheDocument()
    expect(
      screen.queryByText("Find the pedal that gets you closer.")
    ).not.toBeInTheDocument()
    expect(
      await screen.findByRole("link", { name: "Dispatch Master" })
    ).toBeInTheDocument()
    expect(screen.getByText("daily")).toBeInTheDocument()
    expect(screen.getByText("2 available")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "English" })
    ).not.toBeInTheDocument()
  })

  it("reloads pedals when a type filter is selected", async () => {
    renderWithQueryClient(<App />)

    await screen.findByRole("link", { name: "Dispatch Master" })
    fireEvent.click(screen.getByRole("button", { name: "延迟" }))

    await waitFor(() => {
      expect(listPedals).toHaveBeenLastCalledWith(
        {
          type: "delay",
          toneTag: undefined,
          q: "",
          availableOnly: true,
        },
        expect.objectContaining({ signal: expect.any(Object) })
      )
    })
  })

  it("opens a pedal detail route without simulated listening controls", async () => {
    renderWithQueryClient(<App />)

    fireEvent.click(
      await screen.findByRole("link", { name: "Dispatch Master" })
    )

    expect(
      await screen.findByRole("heading", { name: "Dispatch Master" })
    ).toBeInTheDocument()
    expect(getPedal).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ signal: expect.any(Object) })
    )
    expect(screen.queryByText("音色实验室")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "播放音色预览" })
    ).not.toBeInTheDocument()
  })

  it("returns a renter to the selected pedal after development login", async () => {
    window.history.replaceState(null, "", "/pedals/1?lang=en-US")
    renderWithQueryClient(<App />)

    fireEvent.click(
      await screen.findByRole("link", { name: "Sign in to request rental" })
    )
    expect(window.location.pathname).toBe("/login")
    expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
      "/pedals/1?lang=en-US"
    )

    fireEvent.click(
      await screen.findByRole("button", { name: "Enter as renter" })
    )

    await waitFor(() => {
      expect(window.location.pathname).toBe("/pedals/1")
      expect(window.location.search).toBe("?lang=en-US")
    })
    expect(
      screen.getByRole("button", { name: "Submit rental request" })
    ).toBeInTheDocument()
  })

  it("opens the Boss RV-6 detail route from the catalog", async () => {
    vi.mocked(listPedals).mockResolvedValue([bossRv6])
    vi.mocked(getPedal).mockResolvedValue(bossRv6)

    renderWithQueryClient(<App />)

    fireEvent.click(await screen.findByRole("link", { name: "RV-6" }))

    expect(
      await screen.findByRole("heading", { name: "RV-6" })
    ).toBeInTheDocument()
    expect(getPedal).toHaveBeenCalledWith(
      "6",
      expect.objectContaining({ signal: expect.any(Object) })
    )
    expect(screen.getByText("照片待补")).toBeInTheDocument()
    expect(
      document.querySelector("svg[data-blueprint]")
    ).not.toBeInTheDocument()
  })

  it("preserves a 64-bit pedal id from the detail URL", async () => {
    window.history.replaceState(null, "", "/pedals/9223372036854775807")

    renderWithQueryClient(<App />)

    expect(
      await screen.findByRole("heading", { name: "Dispatch Master" })
    ).toBeInTheDocument()
    expect(getPedal).toHaveBeenCalledWith(
      "9223372036854775807",
      expect.objectContaining({ signal: expect.any(Object) })
    )
  })

  it("renders a not-found page for an unknown route", () => {
    window.history.replaceState(null, "", "/unknown")

    renderWithQueryClient(<App />)

    expect(
      screen.getByRole("heading", { name: "页面不存在" })
    ).toBeInTheDocument()
    expect(listPedals).not.toHaveBeenCalled()
  })

  it("redirects an unauthenticated admin route to login", async () => {
    window.history.replaceState(null, "", "/admin/orders")

    renderWithQueryClient(<App />)

    await waitFor(() => {
      expect(window.location.pathname).toBe("/login")
    })
    expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
      "/admin/orders"
    )
  })

  it("allows an admin to reach order management", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(admin)
    window.history.replaceState(null, "", "/admin/orders")

    renderWithQueryClient(<App />)

    expect(
      await screen.findByRole("heading", { name: "订单管理" })
    ).toBeInTheDocument()
  })

  it("shows a forbidden page when a customer opens the admin route", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(customer)
    window.history.replaceState(null, "", "/admin/orders")

    renderWithQueryClient(<App />)

    expect(
      await screen.findByRole("heading", { name: "无权访问" })
    ).toBeInTheDocument()
  })

  it("redirects an unauthenticated inventory route to login", async () => {
    window.history.replaceState(null, "", "/admin/inventory")

    renderWithQueryClient(<App />)

    await waitFor(() => {
      expect(window.location.pathname).toBe("/login")
    })
    expect(new URLSearchParams(window.location.search).get("returnTo")).toBe(
      "/admin/inventory"
    )
  })

  it("allows an admin to reach physical unit inventory", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(admin)
    window.history.replaceState(null, "", "/admin/inventory")

    renderWithQueryClient(<App />)

    expect(
      await screen.findByRole("heading", { name: "单件库存" })
    ).toBeInTheDocument()
  })

  it("shows a forbidden page when a customer opens inventory", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(customer)
    window.history.replaceState(null, "", "/admin/inventory")

    renderWithQueryClient(<App />)

    expect(
      await screen.findByRole("heading", { name: "无权访问" })
    ).toBeInTheDocument()
    expect(listPedalUnits).not.toHaveBeenCalled()
  })

  it("returns signed-in operators to their workspace without a second login", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(admin)
    window.history.replaceState(null, "", "/login?lang=en&returnTo=%2Forders")
    renderWithQueryClient(<App />)
    await screen.findByRole("heading", { name: "Order management" })
    expect(window.location.pathname + window.location.search).toBe(
      "/admin/orders?lang=en"
    )
    expect(devLogin).not.toHaveBeenCalled()
  })

  it("returns to the filtered catalog after inspecting a pedal", async () => {
    window.history.replaceState(null, "", "/?type=delay&lang=en")
    renderWithQueryClient(<App />)
    fireEvent.click(
      await screen.findByRole("link", { name: "Dispatch Master" })
    )
    fireEvent.click(
      await screen.findByRole("link", { name: "Back to catalog" })
    )
    expect(
      await screen.findByRole("button", { name: "Delay" })
    ).toHaveAttribute("aria-pressed", "true")
    expect(document.documentElement.lang).toBe("en-US")
  })

  it("offers a way back from forbidden routes", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(customer)
    window.history.replaceState(null, "", "/admin/inventory")
    renderWithQueryClient(<App />)
    fireEvent.click(await screen.findByRole("link", { name: "返回器材库" }))
    expect(await screen.findByRole("searchbox")).toBeInTheDocument()
  })
})
