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

import { AuthNavigation } from "./AuthNavigation"
import { LoginPage } from "./LoginPage"
import { devLogin, login, logout } from "./api"
import { authKeys } from "./queries"
import type { AuthUser } from "./auth.types"

vi.mock("./api", () => ({
  devLogin: vi.fn(),
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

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

describe("auth components", () => {
  afterEach(() => cleanup())

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(devLogin).mockResolvedValue(customer)
    vi.mocked(login).mockResolvedValue(customer)
    vi.mocked(logout).mockResolvedValue({ ok: true })
    window.history.replaceState(null, "", "/login")
  })

  it("renders the ASCII login banner without a separate marketing panel", () => {
    renderWithClient(<LoginPage onNavigate={vi.fn()} />)

    const banner = screen.getByTestId("login-banner")
    expect(banner).toHaveClass("absolute", "lg:relative")
    expect(screen.getByTestId("ascii-image-source")).toHaveAttribute(
      "src",
      "/images/auth/login-pedal.jpg"
    )
    expect(banner.querySelector("figure")).toHaveClass("login-banner-motion")
    expect(
      screen.queryByText("继续你的 ToneBox 租赁流程")
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "返回器材库" })
    ).not.toBeInTheDocument()
    expect(screen.getAllByRole("heading", { name: "ToneBox" })).toHaveLength(1)
  })

  it("offers development roles and a guest path instead of credentials", () => {
    renderWithClient(<LoginPage onNavigate={vi.fn()} />)

    expect(
      screen.getByRole("button", { name: "以租客身份进入" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "以运营人员身份进入" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "先以游客身份浏览" })
    ).toHaveAttribute("href", "/")
    expect(screen.queryByLabelText("用户名")).not.toBeInTheDocument()
    expect(screen.queryByLabelText("密码")).not.toBeInTheDocument()
  })

  it.each([
    ["customer", "以租客身份进入", customer, "/orders"],
    ["admin", "以运营人员身份进入", admin, "/admin/orders"],
  ] as const)(
    "logs in as %s and navigates to its workspace",
    async (role, label, user, destination) => {
      vi.mocked(devLogin).mockResolvedValue(user)
      const onNavigate = vi.fn()
      const { queryClient } = renderWithClient(
        <LoginPage onNavigate={onNavigate} />
      )

      fireEvent.click(screen.getByRole("button", { name: label }))

      await waitFor(() => expect(onNavigate).toHaveBeenCalledWith(destination))
      expect(devLogin).toHaveBeenCalledWith({ role })
      expect(queryClient.getQueryData(authKeys.me())).toEqual(user)
    }
  )

  it("returns a development renter to the selected pedal with query state", async () => {
    const onNavigate = vi.fn()
    window.history.replaceState(
      null,
      "",
      "/login?returnTo=%2Fpedals%2F2%3Flang%3Den-US"
    )
    renderWithClient(<LoginPage onNavigate={onNavigate} />)

    fireEvent.click(screen.getByRole("button", { name: "以租客身份进入" }))

    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("/pedals/2?lang=en-US")
    })
  })

  it("uses the authenticated role returned by development login", async () => {
    vi.mocked(devLogin).mockResolvedValue(admin)
    const onNavigate = vi.fn()
    window.history.replaceState(null, "", "/login?returnTo=%2Forders")
    renderWithClient(<LoginPage onNavigate={onNavigate} />)

    fireEvent.click(screen.getByRole("button", { name: "以租客身份进入" }))

    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("/admin/orders")
    })
  })

  it("returns to the catalog as a guest without logging in", () => {
    const onNavigate = vi.fn()
    renderWithClient(<LoginPage onNavigate={onNavigate} />)

    fireEvent.click(screen.getByRole("link", { name: "先以游客身份浏览" }))

    expect(onNavigate).toHaveBeenCalledWith("/")
    expect(devLogin).not.toHaveBeenCalled()
  })

  it("preserves modified-click behavior on the guest link", () => {
    const onNavigate = vi.fn()
    renderWithClient(<LoginPage onNavigate={onNavigate} />)
    const guestLink = screen.getByRole("link", {
      name: "先以游客身份浏览",
    })
    guestLink.addEventListener("click", (event) => event.preventDefault(), {
      capture: true,
      once: true,
    })

    fireEvent.click(guestLink, { ctrlKey: true })

    expect(onNavigate).not.toHaveBeenCalled()
  })

  it("keeps development roles available when a seed account is missing", async () => {
    vi.mocked(devLogin).mockRejectedValue(
      new ApiError({
        code: "DEV_ACCOUNT_UNAVAILABLE",
        message: "Development account is unavailable. Run pnpm db:seed.",
        status: 503,
      })
    )
    renderWithClient(<LoginPage onNavigate={vi.fn()} />)

    fireEvent.click(screen.getByRole("button", { name: "以租客身份进入" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "开发账号尚未就绪，请先在后端运行 pnpm db:seed。"
    )
    expect(
      screen.getByRole("button", { name: "以租客身份进入" })
    ).toBeEnabled()
  })

  it("keeps the credential form in production mode", () => {
    renderWithClient(
      <LoginPage isDevelopment={false} onNavigate={vi.fn()} />
    )

    expect(screen.getByLabelText("用户名")).toBeInTheDocument()
    expect(screen.getByLabelText("密码")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "登录" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "以租客身份进入" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "先以游客身份浏览" })
    ).not.toBeInTheDocument()
  })

  it("logs in and returns to a safe internal route", async () => {
    const onNavigate = vi.fn()
    window.history.replaceState(null, "", "/login?returnTo=%2Forders")
    const { queryClient } = renderWithClient(
      <LoginPage isDevelopment={false} onNavigate={onNavigate} />
    )

    fireEvent.change(screen.getByLabelText("用户名"), {
      target: { value: "neo" },
    })
    fireEvent.change(screen.getByLabelText("密码"), {
      target: { value: "correct-password" },
    })
    fireEvent.click(screen.getByRole("button", { name: "登录" }))

    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("/orders")
    })
    expect(login).toHaveBeenCalledWith({
      username: "neo",
      password: "correct-password",
    })
    expect(queryClient.getQueryData(authKeys.me())).toEqual(customer)
  })

  it("rejects an external-looking return path", async () => {
    const onNavigate = vi.fn()
    window.history.replaceState(null, "", "/login?returnTo=%2F%2Fevil.test")
    renderWithClient(
      <LoginPage isDevelopment={false} onNavigate={onNavigate} />
    )

    fireEvent.change(screen.getByLabelText("用户名"), {
      target: { value: "neo" },
    })
    fireEvent.change(screen.getByLabelText("密码"), {
      target: { value: "correct-password" },
    })
    fireEvent.click(screen.getByRole("button", { name: "登录" }))

    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith("/orders"))
  })

  it.each([
    [customer, "/admin/orders", "/orders"],
    [admin, "/orders", "/admin/orders"],
  ] as const)(
    "falls back when %s logs in with an incompatible return path",
    async (user, returnTo, expected) => {
      vi.mocked(login).mockResolvedValue(user)
      const onNavigate = vi.fn()
      window.history.replaceState(
        null,
        "",
        `/login?returnTo=${encodeURIComponent(returnTo)}`
      )
      renderWithClient(
        <LoginPage isDevelopment={false} onNavigate={onNavigate} />
      )

      fireEvent.change(screen.getByLabelText("用户名"), {
        target: { value: "neo" },
      })
      fireEvent.change(screen.getByLabelText("密码"), {
        target: { value: "correct-password" },
      })
      fireEvent.click(screen.getByRole("button", { name: "登录" }))

      await waitFor(() => {
        expect(onNavigate).toHaveBeenCalledWith(expected)
      })
    }
  )

  it("keeps credentials in place when login fails", async () => {
    vi.mocked(login).mockRejectedValue(
      new ApiError({
        code: "INVALID_CREDENTIALS",
        message: "Invalid username or password",
        status: 401,
      })
    )
    renderWithClient(
      <LoginPage isDevelopment={false} onNavigate={vi.fn()} />
    )

    fireEvent.change(screen.getByLabelText("用户名"), {
      target: { value: "neo" },
    })
    fireEvent.change(screen.getByLabelText("密码"), {
      target: { value: "wrong-password" },
    })
    fireEvent.click(screen.getByRole("button", { name: "登录" }))

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "用户名或密码不正确"
    )
    expect(screen.getByLabelText("用户名")).toHaveValue("neo")
    expect(screen.getByLabelText("密码")).toHaveValue("wrong-password")
  })

  it.each([
    [customer, "我的订单", "/orders"],
    [admin, "订单管理", "/admin/orders"],
  ])("shows the role destination for $role", (user, label, href) => {
    renderWithClient(<AuthNavigation onNavigate={vi.fn()} user={user} />)

    expect(screen.getByText(user.displayName)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: label })).toHaveAttribute(
      "href",
      href
    )
  })

  it("shows both order and inventory workspaces to admins", () => {
    renderWithClient(<AuthNavigation onNavigate={vi.fn()} user={admin} />)

    expect(screen.getByRole("link", { name: "订单管理" })).toHaveAttribute(
      "href",
      "/admin/orders"
    )
    expect(screen.getByRole("link", { name: "单件库存" })).toHaveAttribute(
      "href",
      "/admin/inventory"
    )
  })

  it("clears private query caches on logout", async () => {
    const onNavigate = vi.fn()
    const { queryClient } = renderWithClient(
      <AuthNavigation onNavigate={onNavigate} user={customer} />
    )
    queryClient.setQueryData(authKeys.me(), customer)
    queryClient.setQueryData(["orders", "list"], [{ id: "1" }])
    queryClient.setQueryData(["admin-orders", "list", "pending"], [{ id: "1" }])
    queryClient.setQueryData(["admin-inventory", "list"], [{ pedalId: "1" }])

    fireEvent.click(screen.getByRole("button", { name: "退出" }))

    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith("/"))
    expect(queryClient.getQueryData(authKeys.me())).toBeNull()
    expect(queryClient.getQueryData(["orders", "list"])).toBeUndefined()
    expect(
      queryClient.getQueryData(["admin-orders", "list", "pending"])
    ).toBeUndefined()
    expect(
      queryClient.getQueryData(["admin-inventory", "list"])
    ).toBeUndefined()
  })
})
