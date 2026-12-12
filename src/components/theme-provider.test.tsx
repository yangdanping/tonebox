// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ThemeProvider } from "./theme-provider"

describe("ThemeProvider", () => {
  beforeEach(() => {
    const storage = new Map<string, string>()
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    })
    document.documentElement.className = ""
    document.documentElement.style.colorScheme = ""
    document.head.innerHTML = '<meta name="theme-color" content="#fafafa">'
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })
    )
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("keeps native controls and browser chrome aligned with the resolved theme", async () => {
    render(
      <ThemeProvider defaultTheme="dark">
        <div>content</div>
      </ThemeProvider>
    )

    await waitFor(() => {
      expect(document.documentElement).toHaveClass("dark")
    })

    expect(document.documentElement.style.colorScheme).toBe("dark")
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      "content",
      "#121212"
    )
  })

  it("still toggles when the browser blocks preference storage", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("unavailable")
      },
      setItem: () => {
        throw new Error("unavailable")
      },
    })
    render(
      <ThemeProvider>
        <input />
      </ThemeProvider>
    )
    fireEvent.keyDown(document.querySelector("input")!, { key: "d" })
    expect(document.documentElement).toHaveClass("light")
    fireEvent.keyDown(document.body, { key: "d" })
    await waitFor(() => expect(document.documentElement).toHaveClass("dark"))
  })
})
