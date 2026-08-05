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
import { login, logout } from "./api"
import { authKeys } from "./queries"
import type { AuthUser } from "./auth.types"

vi.mock("./api", () => ({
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
    vi.mocked(login).mockResolvedValue(customer)
    vi.mocked(logout).mockResolvedValue({ ok: true })
    window.history.replaceState(null, "", "/login")
  })

  it("logs in and returns to a safe internal route", async () => {
    const onNavigate = vi.fn()
    window.history.replaceState(null, "", "/login?returnTo=%2Forders")
    const { queryClient } = renderWithClient(
      <LoginPage onNavigate={onNavigate} />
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
    renderWithClient(<LoginPage onNavigate={onNavigate} />)

    fireEvent.change(screen.getByLabelText("用户名"), {
      target: { value: "neo" },
    })
    fireEvent.change(screen.getByLabelText("密码"), {
      target: { value: "correct-password" },
    })
    fireEvent.click(screen.getByRole("button", { name: "登录" }))

    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith("/"))
  })

  it("keeps credentials in place when login fails", async () => {
    vi.mocked(login).mockRejectedValue(
      new ApiError({
        code: "INVALID_CREDENTIALS",
        message: "Invalid username or password",
        status: 401,
      })
    )
    renderWithClient(<LoginPage onNavigate={vi.fn()} />)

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

  it("clears private query caches on logout", async () => {
    const onNavigate = vi.fn()
    const { queryClient } = renderWithClient(
      <AuthNavigation onNavigate={onNavigate} user={customer} />
    )
    queryClient.setQueryData(authKeys.me(), customer)
    queryClient.setQueryData(["orders", "list"], [{ id: "1" }])
    queryClient.setQueryData(["admin-orders", "list", "pending"], [{ id: "1" }])

    fireEvent.click(screen.getByRole("button", { name: "退出" }))

    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith("/"))
    expect(queryClient.getQueryData(authKeys.me())).toBeNull()
    expect(queryClient.getQueryData(["orders", "list"])).toBeUndefined()
    expect(
      queryClient.getQueryData(["admin-orders", "list", "pending"])
    ).toBeUndefined()
  })
})
