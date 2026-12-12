import { describe, expect, it, vi } from "vitest"

import { ApiError, requestData } from "./http"

function jsonResponse(body: unknown, init: ResponseInit = {}) {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    ...init,
  })
}

describe("requestData", () => {
  it("includes credentials without adding a content type to GET requests", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: { ok: true } }))

    await expect(
      requestData<{ ok: boolean }>("/auth/me", {
        baseUrl: "http://tonebox.test/",
        fetcher,
      })
    ).resolves.toEqual({ ok: true })

    expect(fetcher).toHaveBeenCalledWith("http://tonebox.test/auth/me", {
      credentials: "include",
    })
  })

  it("serializes JSON bodies and preserves request options", async () => {
    const signal = new AbortController().signal
    const fetcher = vi
      .fn()
      .mockResolvedValue(jsonResponse({ data: { id: "1" } }))

    await requestData<{ id: string }>("/auth/login", {
      baseUrl: "http://tonebox.test",
      fetcher,
      json: { username: "neo", password: "secret" },
      method: "POST",
      signal,
    })

    expect(fetcher).toHaveBeenCalledWith("http://tonebox.test/auth/login", {
      body: JSON.stringify({ username: "neo", password: "secret" }),
      credentials: "include",
      headers: new Headers({ "Content-Type": "application/json" }),
      method: "POST",
      signal,
    })
  })

  it("throws a structured API error", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: "UNAUTHENTICATED",
            message: "Authentication required",
            details: { reason: "expired" },
          },
        },
        { status: 401 }
      )
    )

    const error = await requestData("/auth/me", {
      baseUrl: "http://tonebox.test",
      fetcher,
    }).catch((cause: unknown) => cause)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      name: "ApiError",
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Authentication required",
      details: { reason: "expired" },
    })
  })

  it.each([null, {}, { error: { message: "wrong response" } }])(
    "rejects malformed success envelopes",
    async (body) => {
      await expect(
        requestData("/pedals", {
          baseUrl: "http://tonebox.test",
          fetcher: async () => jsonResponse(body),
        })
      ).rejects.toMatchObject({ code: "INVALID_RESPONSE", status: 200 })
    }
  )

  it("keeps Headers objects when serializing JSON", async () => {
    const fetcher = vi.fn().mockResolvedValue(jsonResponse({ data: null }))
    await requestData("/orders", {
      baseUrl: "http://tonebox.test",
      json: {},
      headers: new Headers({ "Accept-Language": "en" }),
      fetcher,
    })
    const headers = new Headers(fetcher.mock.calls[0][1].headers)
    expect(headers.get("accept-language")).toBe("en")
    expect(headers.get("content-type")).toBe("application/json")
  })
})
