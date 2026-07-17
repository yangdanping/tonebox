import { describe, expect, it } from "vitest"

import { projectBlueprintPoint, resolveYaw } from "./pedal-blueprint-geometry"
import { getBlueprintTemplate } from "./pedal-visual-config"
import type { Pedal } from "./pedals.types"

const rv6: Pedal = {
  id: "6",
  slug: "boss-rv-6",
  brand: "Boss",
  model: "RV-6",
  description: "Compact reverb pedal.",
  dailyRate: "45.00",
  depositAmount: "600.00",
  stockCount: 1,
  imageUrl: null,
  imageAlt: "Boss RV-6 pedal",
  assetSource: "generated",
  audioPreset: {},
  visualConfig: {},
  isActive: true,
  type: { id: "1", slug: "reverb", name: "Reverb" },
  toneTags: [],
}

describe("pedal blueprint data", () => {
  it("selects the Boss RV-6 template from brand and model", () => {
    expect(getBlueprintTemplate(rv6).id).toBe("boss-rv-6")
  })

  it("uses the generic compact template for unknown pedals", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        brand: "Unknown",
        model: "Mystery Box",
      }).id
    ).toBe("generic-compact")
  })

  it("ignores invalid visualConfig template values", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        visualConfig: { blueprintTemplate: "../bad-template" },
      }).id
    ).toBe("boss-rv-6")
  })

  it("allows a known visualConfig template override", () => {
    expect(
      getBlueprintTemplate({
        ...rv6,
        visualConfig: { blueprintTemplate: "generic-compact" },
      }).id
    ).toBe("generic-compact")
  })

  it("projects anchors differently as yaw changes", () => {
    const defaultPoint = projectBlueprintPoint({ x: 40, y: 20, z: 8 }, 0)
    const turnedPoint = projectBlueprintPoint({ x: 40, y: 20, z: 8 }, 18)

    expect(turnedPoint.x).not.toBe(defaultPoint.x)
    expect(turnedPoint.y).not.toBe(defaultPoint.y)
  })

  it("bounds yaw to the readable drag range", () => {
    expect(resolveYaw(100)).toBe(24)
    expect(resolveYaw(-100)).toBe(-24)
  })
})
