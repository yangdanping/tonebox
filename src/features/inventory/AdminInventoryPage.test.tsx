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

import { LocaleProvider } from "@/i18n/LocaleProvider"

import { AdminInventoryPage } from "./AdminInventoryPage"
import { listPedalUnits } from "./api"
import type { PedalInventoryGroup } from "./inventory.types"

vi.mock("./api", () => ({
  listPedalUnits: vi.fn(),
}))

const groups: PedalInventoryGroup[] = [
  {
    pedalId: "9223372036854775807",
    brand: "CODEX Admin Inventory",
    model: "Readonly Model",
    isActive: false,
    units: [
      {
        id: "11",
        assetTag: "CODEX_ADMIN_INVENTORY_A_20260812",
        serialNumber: "CODEX-SERIAL-20260812",
        status: "available",
        createdAt: "2026-08-12T10:00:00.000Z",
        updatedAt: "2026-08-12T10:00:00.000Z",
      },
      {
        id: "12",
        assetTag: "CODEX_ADMIN_INVENTORY_B_20260812",
        serialNumber: null,
        status: "maintenance",
        createdAt: "2026-08-12T10:00:00.000Z",
        updatedAt: "2026-08-12T10:00:00.000Z",
      },
      {
        id: "13",
        assetTag: "CODEX_ADMIN_INVENTORY_C_20260812",
        serialNumber: null,
        status: "retired",
        createdAt: "2026-08-12T10:00:00.000Z",
        updatedAt: "2026-08-12T10:00:00.000Z",
      },
    ],
  },
]

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <AdminInventoryPage
          onNavigate={vi.fn()}
          accountNavigation={<span>Account</span>}
        />
      </LocaleProvider>
    </QueryClientProvider>
  )
}

describe("admin inventory page", () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    window.history.replaceState(null, "", "/admin/inventory")
    vi.mocked(listPedalUnits).mockResolvedValue(groups)
  })

  it("shows grouped internal unit fields and all physical states", async () => {
    renderPage()

    expect(
      await screen.findByRole("heading", { name: "单件库存" })
    ).toBeInTheDocument()
    expect(
      await screen.findByRole("heading", {
        name: "CODEX Admin Inventory Readonly Model",
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("table", {
        name: "CODEX Admin Inventory Readonly Model",
      })
    ).toBeInTheDocument()
    expect(screen.getAllByRole("columnheader")).toHaveLength(3)
    expect(screen.getAllByRole("rowheader")).toHaveLength(3)
    expect(screen.getByText("目录已停用")).toBeInTheDocument()
    expect(screen.getByText("3 台单件")).toBeInTheDocument()
    expect(
      screen.getByText("CODEX_ADMIN_INVENTORY_A_20260812")
    ).toBeInTheDocument()
    expect(screen.getByText("CODEX-SERIAL-20260812")).toBeInTheDocument()
    expect(screen.getAllByText("未录入")).toHaveLength(2)
    expect(screen.getByText("可用")).toBeInTheDocument()
    expect(screen.getByText("维护中")).toBeInTheDocument()
    expect(screen.getByText("已退役")).toBeInTheDocument()
  })

  it("allows an unbroken database-length model name to wrap", async () => {
    const unbrokenName = "X".repeat(120)
    vi.mocked(listPedalUnits).mockResolvedValue([
      {
        ...groups[0],
        brand: unbrokenName,
      },
    ])

    renderPage()

    const heading = await screen.findByRole("heading", {
      name: `${unbrokenName} Readonly Model`,
    })
    expect(heading).toHaveClass("break-words")
    expect(heading.parentElement).toHaveClass("min-w-0")
  })

  it("shows a stable loading skeleton", () => {
    vi.mocked(listPedalUnits).mockReturnValue(new Promise(() => undefined))

    renderPage()

    expect(
      screen.getByRole("status", { name: "正在加载单件库存" })
    ).toBeInTheDocument()
  })

  it("shows a retryable error state", async () => {
    vi.mocked(listPedalUnits)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(groups)

    renderPage()

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "单件库存加载失败，请重试。"
    )
    fireEvent.click(screen.getByRole("button", { name: "重试" }))

    await waitFor(() => expect(listPedalUnits).toHaveBeenCalledTimes(2))
    expect(
      await screen.findByText("CODEX_ADMIN_INVENTORY_A_20260812")
    ).toBeInTheDocument()
  })

  it("explains an empty physical inventory", async () => {
    vi.mocked(listPedalUnits).mockResolvedValue([])

    renderPage()

    expect(
      await screen.findByRole("heading", { name: "尚未登记单件" })
    ).toBeInTheDocument()
    expect(screen.queryByRole("table")).not.toBeInTheDocument()
  })

  it("localizes the read-only inventory for English admins", async () => {
    window.history.replaceState(null, "", "/admin/inventory?lang=en-US")

    renderPage()

    expect(
      await screen.findByRole("heading", { name: "Unit inventory" })
    ).toBeInTheDocument()
    expect(await screen.findByText("Hidden from catalog")).toBeInTheDocument()
    expect(screen.getByText("3 physical units")).toBeInTheDocument()
    expect(screen.getAllByText("Not recorded")).toHaveLength(2)
    expect(screen.getByText("Maintenance")).toBeInTheDocument()
  })
})
