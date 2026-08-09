// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import { ToneBoxBrand } from "./ToneBoxBrand"

describe("ToneBoxBrand", () => {
  afterEach(() => cleanup())

  it("folds both lids downward behind the box body", () => {
    render(<ToneBoxBrand />)

    const leftLid = screen.getByTestId("tonebox-brand-lid-left")
    const rightLid = screen.getByTestId("tonebox-brand-lid-right")
    const body = screen.getByTestId("tonebox-brand-body")

    expect(leftLid).toHaveAttribute("d", "M14 28 6.5 40.75 14 42.25")
    expect(rightLid).toHaveAttribute("d", "M50 28 57.5 40.75 50 42.25")
    expect(
      leftLid.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      rightLid.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it("keeps the box body and top-plane geometry unchanged", () => {
    render(<ToneBoxBrand />)

    expect(screen.getByTestId("tonebox-brand-body")).toHaveAttribute(
      "d",
      "M14 28v19l18 10V39M50 28v19L32 57"
    )
    expect(screen.getByTestId("tonebox-brand-plane")).toHaveAttribute(
      "d",
      "m14 28 18-10 18 10-18 11-18-11Z"
    )
  })

  it("renders a solid eighth note with a curved flag", () => {
    const { container } = render(<ToneBoxBrand />)

    const note = screen.getByTestId("tonebox-brand-note")

    expect(note).toHaveAttribute("fill", "currentColor")
    expect(note).toHaveAttribute("stroke", "none")
    expect(note).toHaveAttribute(
      "d",
      "M36.25 25.5V3.45c0-1.18 1.14-2.02 2.26-1.64l9.1 3.12A3.5 3.5 0 0 1 50 8.24v3.88c0 3.3-1.38 6.22-3.68 8.05-.64.51-1.58-.03-1.4-.82.45-2.04 1.9-3.74 2.28-5.66.4-2.05-.67-3.78-2.57-4.43l-5.18-1.77V25.5h-3.2ZM39.45 25.3c.43 2.63-2.23 5.52-5.96 6.47s-7.14-.41-7.58-3.04c-.43-2.63 2.23-5.52 5.96-6.47s7.14.41 7.58 3.04Z"
    )
    expect(container.querySelector("ellipse")).not.toBeInTheDocument()
  })

  it("adds translucent glass faces without changing the box outline", () => {
    const { container } = render(<ToneBoxBrand />)

    expect(screen.getByTestId("tonebox-brand-glass-top")).toHaveAttribute(
      "d",
      "m14 28 18-10 18 10-18 11-18-11Z"
    )
    expect(screen.getByTestId("tonebox-brand-glass-left")).toHaveAttribute(
      "d",
      "M14 28 32 39 32 57 14 47Z"
    )
    expect(screen.getByTestId("tonebox-brand-glass-right")).toHaveAttribute(
      "d",
      "M32 39 50 28 50 47 32 57Z"
    )
    expect(screen.getByTestId("tonebox-brand-glass-top")).toHaveAttribute(
      "fill",
      expect.stringMatching(/^url\(#.+-glass-top\)$/)
    )
    expect(screen.getByTestId("tonebox-brand-glass-left")).toHaveAttribute(
      "fill",
      expect.stringMatching(/^url\(#.+-glass-left\)$/)
    )
    expect(screen.getByTestId("tonebox-brand-glass-right")).toHaveAttribute(
      "fill",
      expect.stringMatching(/^url\(#.+-glass-right\)$/)
    )

    const topGradient = container.querySelector('[id$="-glass-top"]')
    const leftGradient = container.querySelector('[id$="-glass-left"]')
    const rightGradient = container.querySelector('[id$="-glass-right"]')

    expect(
      Array.from(topGradient?.querySelectorAll("stop") ?? []).map((stop) =>
        stop.getAttribute("stop-opacity")
      )
    ).toEqual(["0.42", "0.16", "0.32"])
    expect(
      Array.from(leftGradient?.querySelectorAll("stop") ?? []).map((stop) =>
        stop.getAttribute("stop-opacity")
      )
    ).toEqual(["0.3", "0.1", "0.24"])
    expect(
      Array.from(rightGradient?.querySelectorAll("stop") ?? []).map((stop) =>
        stop.getAttribute("stop-opacity")
      )
    ).toEqual(["0.2", "0.08", "0.3"])
  })

  it("keeps the glass subtle by default and clearer over imagery", () => {
    const { rerender } = render(<ToneBoxBrand />)

    expect(screen.getByTestId("tonebox-brand-glass")).toHaveAttribute(
      "opacity",
      "0.86"
    )

    rerender(<ToneBoxBrand appearance="overlay" />)

    expect(screen.getByTestId("tonebox-brand-glass")).toHaveAttribute(
      "opacity",
      "1"
    )
  })

  it("keeps the wordmark letter spacing within the readable display limit", () => {
    render(<ToneBoxBrand />)

    expect(screen.getByText("ToneBox")).toHaveClass("tracking-[-0.04em]")
  })
})
