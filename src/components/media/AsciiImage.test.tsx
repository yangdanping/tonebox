// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { drawAsciiImage } from "./ascii-image"
import { AsciiImage } from "./AsciiImage"

vi.mock("./ascii-image", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./ascii-image")>()

  return {
    ...actual,
    drawAsciiImage: vi.fn(),
  }
})

class ResizeObserverMock {
  readonly disconnect = vi.fn()
  readonly observe = vi.fn(() => this.emit())
  readonly unobserve = vi.fn()
  readonly callback: ResizeObserverCallback

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }

  emit(width = 320, height = 180) {
    this.callback(
      [
        {
          contentBoxSize: [],
          contentRect: {
            bottom: height,
            height,
            left: 0,
            right: width,
            top: 0,
            width,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          },
          devicePixelContentBoxSize: [],
          borderBoxSize: [],
          target: document.createElement("div"),
        },
      ],
      this as unknown as ResizeObserver
    )
  }
}

describe("AsciiImage", () => {
  beforeEach(() => {
    vi.mocked(drawAsciiImage).mockReset()
    vi.stubGlobal(
      "ResizeObserver",
      class extends ResizeObserverMock {
        constructor(callback: ResizeObserverCallback) {
          super(callback)
        }
      }
    )
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })
    vi.stubGlobal("cancelAnimationFrame", vi.fn())
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it("defaults to an accessible Diamond canvas and draws after loading", async () => {
    render(<AsciiImage alt="Pedalboard on stage" src="/pedalboard.jpg" />)

    const canvas = screen.getByRole("img", {
      name: "Pedalboard on stage",
    })
    expect(canvas).toHaveAttribute("data-effect", "diamond")
    expect(canvas.closest("figure")).toHaveClass("aspect-video")

    const source = screen.getByTestId("ascii-image-source")
    expect(source).toHaveAttribute("loading", "lazy")
    expect(source).toHaveAttribute("fetchpriority", "auto")
    Object.defineProperties(source, {
      complete: { configurable: true, value: true },
      naturalHeight: { configurable: true, value: 240 },
      naturalWidth: { configurable: true, value: 378 },
    })
    fireEvent.load(source)

    await waitFor(() =>
      expect(drawAsciiImage).toHaveBeenCalledWith(
        expect.objectContaining({
          canvas,
          image: source,
          width: 320,
          height: 180,
          options: expect.objectContaining({
            effect: "diamond",
            cellSize: 10,
            contrast: 1.18,
            fit: "cover",
          }),
        })
      )
    )
  })

  it("forwards resolved visual props to the renderer", async () => {
    render(
      <AsciiImage
        alt="Pedalboard"
        cellSize={14}
        contrast={1.4}
        fit="contain"
        maxDevicePixelRatio={1.5}
        src="/pedalboard.jpg"
      />
    )

    const source = screen.getByTestId("ascii-image-source")
    Object.defineProperties(source, {
      complete: { configurable: true, value: true },
      naturalHeight: { configurable: true, value: 240 },
      naturalWidth: { configurable: true, value: 378 },
    })
    fireEvent.load(source)

    await waitFor(() =>
      expect(drawAsciiImage).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            cellSize: 14,
            contrast: 1.4,
            fit: "contain",
            maxDevicePixelRatio: 1.5,
          }),
        })
      )
    )
  })

  it("reveals the original image with real alternative text on failure", () => {
    render(<AsciiImage alt="Pedalboard on stage" src="/missing.jpg" />)

    const source = screen.getByTestId("ascii-image-source")
    fireEvent.error(source)

    expect(screen.getByAltText("Pedalboard on stage")).toHaveAttribute(
      "data-render-state",
      "fallback"
    )
    expect(
      screen.queryByRole("img", { name: "Pedalboard on stage" })
    ).toBe(source)
  })

  it("keeps an accessible image when ResizeObserver is unavailable", () => {
    vi.stubGlobal("ResizeObserver", undefined)

    render(<AsciiImage alt="Pedalboard on stage" src="/pedalboard.jpg" />)

    expect(
      screen.getByRole("img", { name: "Pedalboard on stage" })
    ).toHaveAttribute("data-effect", "diamond")
  })
})
