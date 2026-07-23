import { describe, expect, it } from "vitest"

import {
  getPedalTypeColor,
  getPedalTypeColorStyle,
  getPedalTypeDisplayColor,
  PEDAL_TYPE_COLORS,
} from "./pedal-type-colors"

describe("pedal type colors", () => {
  it("uses the sampled Boss pedal colors", () => {
    expect(PEDAL_TYPE_COLORS).toEqual({
      delay: "#c4bbad",
      reverb: "#948d86",
      fuzz: "#9ba6af",
      overdrive: "#f6cf5f",
      chorus: "#9fc8e2",
    })
  })

  it("maps catalog type slugs to the Boss color families", () => {
    expect(getPedalTypeColor("delay")).toBe("#c4bbad")
    expect(getPedalTypeColor("reverb")).toBe("#948d86")
    expect(getPedalTypeColor("fuzz")).toBe("#9ba6af")
    expect(getPedalTypeColor("drive")).toBe("#f6cf5f")
    expect(getPedalTypeColor("overdrive")).toBe("#f6cf5f")
    expect(getPedalTypeColor("modulation")).toBe("#9fc8e2")
    expect(getPedalTypeColor("chorus")).toBe("#9fc8e2")
  })

  it("separates delay and reverb with stronger UI display colors", () => {
    expect(getPedalTypeDisplayColor("delay")).toBe("#d8c7ad")
    expect(getPedalTypeDisplayColor("reverb")).toBe("#766d7d")
  })

  it("keeps inactive colors readable while preserving selected-state contrast", () => {
    expect(getPedalTypeColorStyle("delay").color).toBe("var(--foreground)")
    expect(getPedalTypeColorStyle("reverb").color).toBe("var(--foreground)")
    expect(getPedalTypeColorStyle("reverb", true).color).toBe("#f8fafc")
    expect(getPedalTypeColorStyle("drive", true).color).toBe("#171717")
  })
})
