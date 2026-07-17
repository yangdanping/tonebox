import type * as React from "react"
import { describe, expect, it } from "vitest"

import { shouldHandleClientNavigation } from "./navigation"

function navigationEvent(
  overrides: Partial<React.MouseEvent<HTMLAnchorElement>> = {}
) {
  return {
    altKey: false,
    button: 0,
    ctrlKey: false,
    currentTarget: { target: "" },
    defaultPrevented: false,
    metaKey: false,
    shiftKey: false,
    ...overrides,
  } as React.MouseEvent<HTMLAnchorElement>
}

describe("shouldHandleClientNavigation", () => {
  it("keeps modified link clicks native", () => {
    expect(
      shouldHandleClientNavigation(navigationEvent({ metaKey: true }))
    ).toBe(false)
    expect(
      shouldHandleClientNavigation(navigationEvent({ ctrlKey: true }))
    ).toBe(false)
    expect(
      shouldHandleClientNavigation(
        navigationEvent({
          currentTarget: { target: "_blank" } as HTMLAnchorElement,
        })
      )
    ).toBe(false)
  })

  it("handles an unmodified primary click in the client router", () => {
    expect(shouldHandleClientNavigation(navigationEvent())).toBe(true)
  })
})
