import { describe, expect, it } from "vitest"

import { getPedalMediaPresentation } from "./pedal-media"

describe("pedal media presentation", () => {
  it("accepts the small set of authored media presentation values", () => {
    expect(
      getPedalMediaPresentation({
        typeSlug: "drive",
        visualConfig: {
          accentColor: "#2563eb",
          mediaFit: "contain",
          mediaPosition: "top",
        },
      })
    ).toEqual({
      accentColor: "#2563eb",
      fit: "contain",
      position: "top",
    })
  })

  it("falls back safely when visual config contains unsupported values", () => {
    expect(
      getPedalMediaPresentation({
        typeSlug: "reverb",
        visualConfig: {
          accentColor: "url(javascript:alert(1))",
          mediaFit: "stretch",
          mediaPosition: "13px 42%",
        },
      })
    ).toEqual({
      accentColor: "#766d7d",
      fit: "cover",
      position: "center",
    })
  })
})
