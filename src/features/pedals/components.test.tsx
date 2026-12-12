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
import type { AuthUser } from "@/features/auth/auth.types"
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

const bossBd2: Pedal = {
  ...dispatchMaster,
  id: "2",
  slug: "boss-bd-2-blues-driver",
  brand: "Boss",
  model: "BD-2 Blues Driver",
  imageUrl: "/images/pedals/boss-bd-2-blues-driver.jpg",
  imageAlt: "Boss BD-2 Blues Driver pedal",
  assetSource: "reference_photo",
  imageCredit: "El Grafo",
  imageLicense: "CC BY-SA 4.0",
  imageLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  imageSourceUrl:
    "https://commons.wikimedia.org/wiki/File:BOSS_Blues_Driver_BD-2.jpg",
  visualConfig: {
    accentColor: "#2563eb",
    mediaFit: "contain",
    mediaPosition: "center",
  },
  type: { id: "1", slug: "drive", name: "Drive" },
}

const customer: AuthUser = {
  id: "2",
  username: "neo",
  role: "customer",
  displayName: "Neo",
}

const admin: AuthUser = {
  id: "1",
  username: "ydp",
  role: "admin",
  displayName: "YDP",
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

function expectCatalogResultGridLayout(grid: HTMLElement) {
  expect(grid).toHaveClass("grid")
  expect(grid).toHaveClass("sm:grid-cols-2")
  expect(grid).toHaveClass("xl:grid-cols-3")
  expect(grid).not.toHaveClass("grid-cols-4")
  expect(grid).not.toHaveClass("sm:grid-cols-4")
  expect(grid).not.toHaveClass("md:grid-cols-4")
  expect(grid).not.toHaveClass("lg:grid-cols-4")
  expect(grid).not.toHaveClass("xl:grid-cols-4")
  expect(grid).not.toHaveClass("2xl:grid-cols-4")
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
      screen.getByRole("searchbox", { name: "搜索品牌或型号" })
    ).toHaveAttribute("name", "catalog-search")
    expect(
      screen.getByRole("searchbox", { name: "搜索品牌或型号" })
    ).toHaveAttribute("autocomplete", "off")

    await screen.findByRole("link", { name: "Dispatch Master" })
  })

  it("keeps mobile filters collapsed until requested and exposes active filters", async () => {
    window.history.replaceState(null, "", "/?type=delay&tone=wash")

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const trigger = screen.getByRole("button", { name: /筛选/ })
    const groups = screen.getByTestId("catalog-filter-groups")

    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(trigger).toHaveAttribute("aria-controls", "catalog-filter-groups")
    expect(within(trigger).getByText("2")).toBeInTheDocument()
    expect(groups).toHaveClass("hidden", "lg:grid")

    fireEvent.click(trigger)

    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(groups).toHaveClass("grid")
    expect(groups).not.toHaveClass("hidden")

    await screen.findByRole("link", { name: "Dispatch Master" })
  })

  it("places controls beside a bounded one-to-three-column result grid", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const modelLink = await screen.findByRole("link", {
      name: "Dispatch Master",
    })
    const content = screen.getByTestId("catalog-content")
    const controls = screen.getByTestId("catalog-controls")
    const results = screen.getByTestId("catalog-results")
    const grid = screen.getByTestId("catalog-grid")
    const search = screen.getByRole("searchbox", {
      name: "搜索品牌或型号",
    })
    const card = modelLink.closest("article")
    const heroHeaderInner = screen.getByRole("banner").firstElementChild

    expect(content).toHaveClass(
      "max-w-[96rem]",
      "lg:grid-cols-[16rem_minmax(0,1fr)]",
      "lg:gap-8"
    )
    expect(controls).toHaveClass("lg:sticky", "lg:top-6")
    expect(controls).toContainElement(search)
    expect(results).toContainElement(card)
    expect(results).toHaveClass("min-w-0")
    expectCatalogResultGridLayout(grid)
    expect(heroHeaderInner).toHaveClass("max-w-[96rem]")
  })

  it("uses the same bounded layout for the pending catalog grid", async () => {
    vi.mocked(listPedals).mockImplementation(() => new Promise(() => {}))

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const results = screen.getByTestId("catalog-results")
    const loadingGrid = await screen.findByRole("status")

    expect(results).toContainElement(loadingGrid)
    expectCatalogResultGridLayout(loadingGrid)
  })

  it("uses the full-bleed Diamond hero as a transparent header backdrop", () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const hero = screen.getByTestId("catalog-hero")
    const content = screen.getByTestId("catalog-content")
    const header = screen.getByRole("banner")
    const banner = screen.getByRole("img", {
      name: "舞台上的吉他效果器踏板",
    })
    const search = screen.getByRole("searchbox", {
      name: "搜索品牌或型号",
    })

    expect(banner).toHaveAttribute("data-effect", "diamond")
    expect(hero).toHaveClass("w-full")
    expect(hero).toContainElement(header)
    expect(hero).toContainElement(banner)
    expect(header).toHaveClass("relative", "bg-transparent")
    expect(content).toContainElement(search)
    expect(hero).not.toContainElement(search)
    expect(screen.getByTestId("tonebox-brand-glass")).toHaveAttribute(
      "opacity",
      "1"
    )
    expect(
      banner.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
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

  it("uses compact filter corners and keeps active all-options legible in dark mode", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    await screen.findByRole("link", { name: "Dispatch Master" })

    for (const name of ["全部类型", "全部音色"]) {
      const button = screen.getByRole("button", { name })

      expect(button).toHaveClass(
        "rounded-md",
        "dark:bg-foreground",
        "dark:text-background",
        "dark:hover:bg-foreground/90"
      )
      expect(button).not.toHaveClass("rounded-full")
    }
  })

  it("does not render an empty result state when the catalog request fails", async () => {
    vi.mocked(listPedals).mockRejectedValue(new Error("catalog offline"))

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "catalog offline"
    )
    expect(
      screen.queryByRole("heading", {
        name: "没有找到匹配的效果器",
      })
    ).not.toBeInTheDocument()
  })

  it("keeps rentable results usable if only the filter metadata fails", async () => {
    vi.mocked(getCatalogFilters).mockRejectedValue(new Error("filters offline"))
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)
    expect(await screen.findByRole("alert")).toHaveTextContent("筛选项加载失败")
    expect(
      await screen.findByRole("link", { name: "Dispatch Master" })
    ).toBeInTheDocument()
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
      within(card as HTMLElement)
        .getByText("照片待补")
        .closest("[data-media-state='pending']")
    ).toHaveStyle({ "--pedal-accent-color": "#7187ff" })
  })

  it("uses an honest detail link without promising listening", async () => {
    const onNavigate = vi.fn()

    renderWithQueryClient(<CatalogPage onNavigate={onNavigate} />)

    const detailLink = await screen.findByRole("link", {
      name: "Dispatch Master",
    })
    expect(detailLink).toHaveTextContent("查看详情")
    expect(
      screen.getAllByRole("article")[0].querySelectorAll("a")
    ).toHaveLength(1)
    expect(detailLink).toHaveAttribute("href", "/pedals/1")
    expect(screen.queryByText("查看与试听")).not.toBeInTheDocument()

    fireEvent.click(detailLink)

    expect(onNavigate).toHaveBeenCalledWith("/pedals/1")
  })

  it("updates the search URL immediately and sends one request after a burst of typing", async () => {
    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)
    await screen.findByRole("link", { name: "Dispatch Master" })
    vi.mocked(listPedals).mockClear()
    const input = screen.getByRole("searchbox")
    for (const value of ["D", "Dis", "Dispatch"]) {
      fireEvent.change(input, { target: { value } })
    }
    expect(new URLSearchParams(window.location.search).get("q")).toBe(
      "Dispatch"
    )
    expect(listPedals).not.toHaveBeenCalled()
    await waitFor(() => expect(listPedals).toHaveBeenCalledTimes(1))
    expect(listPedals).toHaveBeenCalledWith(
      expect.objectContaining({ q: "Dispatch" }),
      expect.objectContaining({ signal: expect.any(Object) })
    )
  })

  it("restores catalog filters from the URL and writes changes back", async () => {
    window.history.replaceState(
      null,
      "",
      "/?lang=zh-CN&type=delay&tone=wash&q=ambient"
    )

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    expect(
      screen.getByRole("searchbox", { name: "搜索品牌或型号" })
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

  it("renders an honest photo-pending state without inventing product geometry", async () => {
    vi.mocked(listPedals).mockResolvedValue([bossRv6])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    expect(await screen.findByText("照片待补")).toBeInTheDocument()
    expect(screen.getByText("Boss")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "RV-6" })).toBeInTheDocument()
    expect(
      document.querySelector("svg[data-blueprint]")
    ).not.toBeInTheDocument()
    expect(screen.queryByText("E.LEVEL")).not.toBeInTheDocument()
  })

  it("renders a licensed reference image with an explicit label", async () => {
    vi.mocked(listPedals).mockResolvedValue([bossBd2])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    const image = await screen.findByRole("img", {
      name: "Boss BD-2 Blues Driver pedal",
    })
    expect(image).toHaveAttribute(
      "src",
      "/images/pedals/boss-bd-2-blues-driver.jpg"
    )
    expect(image).toHaveClass("object-contain")
    expect(screen.getByText("型号参考图")).toBeInTheDocument()
  })

  it("falls back to an unavailable-photo state when an image fails", async () => {
    vi.mocked(listPedals).mockResolvedValue([
      {
        ...bossBd2,
        imageUrl: "https://assets.example/missing.jpg",
        imageAlt: "Broken Boss BD-2 reference image",
      },
    ])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    fireEvent.error(
      await screen.findByRole("img", {
        name: "Broken Boss BD-2 reference image",
      })
    )

    expect(screen.getByText("照片暂不可用")).toBeInTheDocument()
    expect(screen.queryByText("型号参考图")).not.toBeInTheDocument()
    expect(
      document.querySelector("svg[data-blueprint]")
    ).not.toBeInTheDocument()
  })

  it("labels ToneBox inventory photography as the actual rental unit", async () => {
    vi.mocked(listPedals).mockResolvedValue([
      {
        ...bossBd2,
        assetSource: "inventory_photo",
        imageCredit: null,
        imageLicense: null,
        imageLicenseUrl: null,
        imageSourceUrl: null,
      },
    ])

    renderWithQueryClient(<CatalogPage onNavigate={vi.fn()} />)

    await screen.findByRole("img", { name: "Boss BD-2 Blues Driver pedal" })
    expect(screen.getByText("实物图")).toBeInTheDocument()
  })

  it("navigates to detail from the card media area", async () => {
    const onNavigate = vi.fn()
    vi.mocked(listPedals).mockResolvedValue([bossRv6])

    renderWithQueryClient(<CatalogPage onNavigate={onNavigate} />)

    fireEvent.click(
      await screen.findByRole("img", { name: "Boss RV-6：照片待补" })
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

  it("keeps a photo-pending detail honest and blueprint-free", async () => {
    vi.mocked(getPedal).mockResolvedValue(bossRv6)

    renderWithQueryClient(<PedalDetailPage id="6" onNavigate={vi.fn()} />)

    expect(await screen.findByText("照片待补")).toBeInTheDocument()
    expect(screen.getAllByText("RV-6")).toHaveLength(1)
    expect(screen.getByText("¥600.00")).toBeInTheDocument()
    expect(screen.queryByText("E.LEVEL")).not.toBeInTheDocument()
    expect(
      document.querySelector("svg[data-blueprint]")
    ).not.toBeInTheDocument()
  })

  it("shows reference-photo credit, license, source, and honest-use note", async () => {
    vi.mocked(getPedal).mockResolvedValue(bossBd2)

    renderWithQueryClient(<PedalDetailPage id="2" onNavigate={vi.fn()} />)

    expect(await screen.findByText("El Grafo")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by-sa/4.0/"
    )
    expect(screen.getByRole("link", { name: "查看图片来源" })).toHaveAttribute(
      "href",
      "https://commons.wikimedia.org/wiki/File:BOSS_Blues_Driver_BD-2.jpg"
    )
    expect(
      screen.getByText(
        "型号参考图用于识别产品；实际出租单元可能有正常使用痕迹。"
      )
    ).toBeInTheDocument()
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

  it("shows role-appropriate rental actions on pedal detail", async () => {
    const { unmount } = renderWithQueryClient(
      <PedalDetailPage currentUser={null} id="1" onNavigate={vi.fn()} />
    )

    expect(
      await screen.findByRole("link", { name: "登录后申请租赁" })
    ).toBeInTheDocument()
    unmount()

    renderWithQueryClient(
      <PedalDetailPage currentUser={admin} id="1" onNavigate={vi.fn()} />
    )
    expect(
      await screen.findByText("运营账号不能创建租赁申请。")
    ).toBeInTheDocument()
    cleanup()

    renderWithQueryClient(
      <PedalDetailPage currentUser={customer} id="1" onNavigate={vi.fn()} />
    )
    expect(
      await screen.findByRole("button", { name: "提交租赁申请" })
    ).toBeInTheDocument()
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
