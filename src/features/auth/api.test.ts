import { describe, expect, it, vi } from "vitest"

import { ApiError } from "@/api/http"

import { devLogin, getCurrentUser, login, logout } from "./api"
import type { AuthUser } from "./auth.types"

const user: AuthUser = {
  id: "2",
  username: "neo",
  role: "customer",
  displayName: "Neo",
}

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    ...init,
  })
}

describe("auth api", () => {
  it("maps an unauthenticated current-user response to null", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "UNAUTHENTICATED",
            message: "Authentication required",
            details: {},
          },
        },
        { status: 401 }
      )
    )

    await expect(
      getCurrentUser({ baseUrl: "http://tonebox.test", fetcher })
    ).resolves.toBeNull()
  })

  it("does not hide non-authentication current-user errors", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "INTERNAL_ERROR",
            message: "Internal server error",
            details: {},
          },
        },
        { status: 500 }
      )
    )

    await expect(
      getCurrentUser({ baseUrl: "http://tonebox.test", fetcher })
    ).rejects.toMatchObject({
      name: "ApiError",
      code: "INTERNAL_ERROR",
      status: 500,
    })
  })

  it("posts login JSON and returns the safe user", async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: user }))

    await expect(
      login(
        { username: "neo", password: "correct-password" },
        { baseUrl: "http://tonebox.test", fetcher }
      )
    ).resolves.toEqual(user)

    expect(fetcher).toHaveBeenCalledWith("http://tonebox.test/auth/login", {
      body: JSON.stringify({
        username: "neo",
        password: "correct-password",
      }),
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST",
    })
  })

  it("posts a development role without sending credentials", async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: user }))

    await expect(
      devLogin(
        { role: "customer" },
        { baseUrl: "http://tonebox.test", fetcher }
      )
    ).resolves.toEqual(user)

    expect(fetcher).toHaveBeenCalledWith(
      "http://tonebox.test/auth/dev-login",
      {
        body: JSON.stringify({ role: "customer" }),
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }
    )
  })

  it("posts an idempotent logout request", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: { ok: true } }))

    await expect(
      logout({ baseUrl: "http://tonebox.test", fetcher })
    ).resolves.toEqual({ ok: true })
    expect(fetcher).toHaveBeenCalledWith("http://tonebox.test/auth/logout", {
      credentials: "include",
      method: "POST",
    })
  })

  it("exposes API errors to login forms", async () => {
    const error = new ApiError({
      code: "INVALID_CREDENTIALS",
      message: "Invalid username or password",
      status: 401,
    })

    expect(error.code).toBe("INVALID_CREDENTIALS")
  })
})
