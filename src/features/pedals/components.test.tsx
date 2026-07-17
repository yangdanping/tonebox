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

import { CatalogPage } from "./CatalogPage"
import { PedalDetailPage } from "./PedalDetailPage"
import { getCatalogFilters, getPedal, listPedals } from "./api"
import type { Pedal } from "./pedals.types"

vi.mock("./api", () => ({
  getCatalogFilters: vi.fn(),
  getPedal: vi.fn(),
  listPedals: vi.fn(),
}))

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
  assetSource: "generated",
  audioPreset: { family: "delay" },
  visualConfig: { baseColor: "#7187ff", knobCount: 4 },
  isActive: true,
  type: { id: "2", slug: "delay", name: "Delay" },
  toneTags: [{ id: "7", slug: "wash", name: "Wash", color: "#818cf8" }],
}

const outOfStockDispatchMaster: Pedal = {
  ...dispatchMaster,
  stockCount: 0,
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

describe("pedal feature components", () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, "", "/")
    vi.mocked(getCatalogFilters).mockResolvedValue({
      toneTags: dispatchMaster.toneTags,
      pedalTypes: [dispatchMaster.type],
    })
    vi.mocked(getPedal).mockResolvedValue(dispatchMaster)
    vi.mocked(listPedals).mockResolvedValue([dispatchMaster])
  })

  it("renders catalog data and delegates card navigation", async () => {
    const onNavigate = vi.fn()

    renderWithQueryClient(<CatalogPage onNavigate={onNavigate} />)

    fireEvent.click(
      await screen.findByRole("link", { name: "Dispatch Master" })
    )

    expect(screen.getByText("EarthQuaker Devices")).toBeInTheDocument()
    expect(screen.getByText("¥45.00")).toBeInTheDocument()
    expect(screen.getByText("日租")).toBeInTheDocument()
    expect(onNavigate).toHaveBeenCalledWith("/pedals/1")
  })

  it("renders the compact brand header and a named catalog search", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    expect(
      screen.getByRole("heading", { level: 1, name: "ToneBox" })
    ).toBeInTheDocument()
    expect(screen.queryByText("器材库")).not.toBeInTheDocument()
    expect(screen.getByTestId("tonebox-brand-icon")).toHaveAttribute(
      "aria-hidden",
      "true"
    )
    expect(
      screen.queryByText("找到更接近你声音的效果器。")
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("searchbox", { name: "搜索音色或型号" })
    ).toHaveAttribute("name", "catalog-search")
    expect(
      screen.getByRole("searchbox", { name: "搜索音色或型号" })
    ).toHaveAttribute("autocomplete", "off")

    await screen.findByRole("link", { name: "Dispatch Master" })
  })

  it("keeps tone filters while omitting descriptions and tone tags from catalog cards", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const modelLink = await screen.findByRole("link", {
      name: "Dispatch Master",
    })
    const card = modelLink.closest("article")

    expect(card).not.toBeNull()
    expect(screen.getByRole("button", { name: "铺底" })).toBeInTheDocument()
    expect(
      within(card as HTMLElement).queryByText(
        "紧凑的延迟与混响声音，适合氛围尾音、柔和重复和干净的渐强。"
      )
    ).not.toBeInTheDocument()
    expect(
      within(card as HTMLElement).queryByText("铺底")
    ).not.toBeInTheDocument()
  })

  it("applies the Boss pedal type color to filters and card badges", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const modelLink = await screen.findByRole("link", {
      name: "Dispatch Master",
    })
    const card = modelLink.closest("article")
    const typeFilter = screen.getByRole("button", { name: "延迟" })
    const typeBadge = within(card as HTMLElement).getByText("延迟")

    expect(typeFilter).toHaveStyle({ "--pedal-type-color": "#d8c7ad" })
    expect(typeBadge).toHaveStyle({ "--pedal-type-color": "#d8c7ad" })
    expect(card).toHaveAttribute("data-pedal-type", "delay")
    expect(card).toHaveStyle({ "--pedal-type-color": "#d8c7ad" })
    expect(
      within(card as HTMLElement).getByRole("group", {
        name: "EarthQuaker Devices Dispatch Master blueprint",
      })
    ).toHaveStyle({ "--pedal-type-color": "#d8c7ad" })
  })

  it("uses an honest detail link without promising listening", async () => {
    const onNavigate = vi.fn()

    renderWithQueryClient(<CatalogPage onNavigate={onNavigate} />)

    const detailLink = await screen.findByRole("link", {
      name: "查看详情",
    })
    expect(detailLink).toHaveAttribute("href", "/pedals/1")
    expect(screen.queryByText("查看与试听")).not.toBeInTheDocument()

    fireEvent.click(detailLink)

    expect(onNavigate).toHaveBeenCalledWith("/pedals/1")
  })

  it("restores catalog filters from the URL and writes changes back", async () => {
    window.history.replaceState(
      null,
      "",
      "/?lang=zh-CN&type=delay&tone=wash&q=ambient"
    )

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    expect(
      screen.getByRole("searchbox", { name: "搜索音色或型号" })
    ).toHaveValue("ambient")
    expect(await screen.findByRole("button", { name: "延迟" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByRole("button", { name: "铺底" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    await waitFor(() => {
      expect(listPedals).toHaveBeenLastCalledWith(
        {
          type: "delay",
          toneTag: "wash",
          q: "ambient",
          availableOnly: true,
        },
        expect.objectContaining({ signal: expect.any(Object) })
      )
    })

    fireEvent.click(screen.getByRole("button", { name: "全部类型" }))

    expect(new URLSearchParams(window.location.search).get("type")).toBeNull()
    expect(new URLSearchParams(window.location.search).get("tone")).toBe("wash")
    expect(new URLSearchParams(window.location.search).get("lang")).toBe(
      "zh-CN"
    )
  })

  it("renders a Boss RV-6 blueprint thumbnail when no image exists", async () => {
    vi.mocked(listPedals).mockResolvedValue([bossRv6])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const blueprint = await screen.findByRole("group", {
      name: "Boss RV-6 blueprint",
    })
    expect(blueprint).toBeInTheDocument()
    expect(within(blueprint).getByText("Reverb")).toHaveAttribute(
      "data-blueprint-effect-label",
      "true"
    )
    expect(within(blueprint).getByText("Reverb")).toHaveAttribute(
      "font-size",
      String(14.5 / 1.7)
    )
    expect(within(blueprint).getByText("RV-6")).toHaveAttribute(
      "data-blueprint-model-label",
      "true"
    )
    expect(within(blueprint).getByText("RV-6")).toHaveAttribute(
      "font-size",
      String(6 / 1.7)
    )
    expect(screen.queryByText("E.LEVEL")).not.toBeInTheDocument()
    expect(
      document.querySelector("[data-blueprint-layer='detail-engineering']")
    ).not.toBeInTheDocument()
    expect(
      document.querySelector("[data-blueprint-layer='detail-callouts']")
    ).not.toBeInTheDocument()
  })

  it("renders a real image before blueprint fallback", async () => {
    vi.mocked(listPedals).mockResolvedValue([
      {
        ...bossRv6,
        imageUrl: "https://assets.example/rv-6.jpg",
        imageAlt: "Actual Boss RV-6 rental unit",
      },
    ])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const image = await screen.findByRole("img", {
      name: "Actual Boss RV-6 rental unit",
    })
    expect(image).toHaveAttribute("src", "https://assets.example/rv-6.jpg")
    expect(
      screen.queryByRole("group", { name: "Boss RV-6 blueprint" })
    ).not.toBeInTheDocument()
  })

  it("falls back to the blueprint when the real image fails", async () => {
    vi.mocked(listPedals).mockResolvedValue([
      {
        ...bossRv6,
        imageUrl: "https://assets.example/missing.jpg",
        imageAlt: "Broken Boss RV-6 rental unit",
      },
    ])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    fireEvent.error(
      await screen.findByRole("img", { name: "Broken Boss RV-6 rental unit" })
    )

    expect(
      screen.getByRole("group", { name: "Boss RV-6 blueprint" })
    ).toBeInTheDocument()
  })

  it("navigates to detail from the card media area", async () => {
    const onNavigate = vi.fn()
    vi.mocked(listPedals).mockResolvedValue([bossRv6])

    renderWithQueryClient(<CatalogPage onNavigate={onNavigate} />)

    fireEvent.click(
      await screen.findByRole("link", { name: "查看 Boss RV-6 详情" })
    )

    expect(onNavigate).toHaveBeenCalledWith("/pedals/6")
  })

  it("shows only rentable inventory without exposing an out-of-stock catalog toggle", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    await screen.findByRole("link", { name: "Dispatch Master" })

    expect(listPedals).toHaveBeenCalledWith(
      {
        type: undefined,
        toneTag: undefined,
        q: "",
        availableOnly: true,
      },
      expect.objectContaining({ signal: expect.any(Object) })
    )
    expect(screen.queryByLabelText("仅看有库存")).not.toBeInTheDocument()
  })

  it("loads the detail view without simulated listening controls", async () => {
    renderWithQueryClient(<PedalDetailPage id="1" onNavigate={vi.fn()} />)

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

  it("keeps the renter description and omits tone tags on the detail page", async () => {
    renderWithQueryClient(<PedalDetailPage id="1" onNavigate={vi.fn()} />)

    expect(
      await screen.findByText(
        "紧凑的延迟与混响声音，适合氛围尾音、柔和重复和干净的渐强。"
      )
    ).toBeInTheDocument()
    expect(screen.queryByText("铺底")).not.toBeInTheDocument()
  })

  it("renders the detail blueprint with static knob and I/O labels", async () => {
    vi.mocked(getPedal).mockResolvedValue(bossRv6)

    renderWithQueryClient(<PedalDetailPage id="6" onNavigate={vi.fn()} />)

    expect(
      await screen.findByRole("group", { name: "Boss RV-6 blueprint" })
    ).toBeInTheDocument()
    expect(screen.getByText("E.LEVEL")).toBeInTheDocument()
    expect(screen.getByText("MODE")).toBeInTheDocument()
    expect(screen.getByText(/OUTPUT B/)).toBeInTheDocument()
    expect(screen.getByText(/INPUT A/)).toBeInTheDocument()
    expect(
      document.querySelector("[data-blueprint-layer='detail-engineering']")
    ).toBeInTheDocument()
  })

  it("keeps the detail blueprint static without interactive callouts", async () => {
    vi.mocked(getPedal).mockResolvedValue(bossRv6)

    renderWithQueryClient(<PedalDetailPage id="6" onNavigate={vi.fn()} />)

    await screen.findByRole("group", { name: "Boss RV-6 blueprint" })

    expect(
      screen.queryByRole("button", { name: "E.LEVEL" })
    ).not.toBeInTheDocument()
    expect(screen.queryByLabelText("E.LEVEL anchor")).not.toBeInTheDocument()
    expect(
      document.querySelector("[data-blueprint-layer='detail-callouts']")
    ).not.toBeInTheDocument()
  })

  it("keeps out-of-stock pedal details visible with unavailable copy", async () => {
    vi.mocked(getPedal).mockResolvedValue(outOfStockDispatchMaster)

    renderWithQueryClient(<PedalDetailPage id="1" onNavigate={vi.fn()} />)

    expect(
      await screen.findByRole("heading", { name: "Dispatch Master" })
    ).toBeInTheDocument()
    expect(getPedal).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({ signal: expect.any(Object) })
    )
    expect(screen.getByText("暂无库存")).toBeInTheDocument()
  })

  it("reloads pedals when a catalog type filter changes", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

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
})
