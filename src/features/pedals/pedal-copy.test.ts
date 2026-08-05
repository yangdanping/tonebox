import { describe, expect, it } from "vitest"

import { translate } from "@/i18n/translation"

import { getPedalDescription, getPedalTypeLabel } from "./pedal-copy"
import type { Pedal, PedalType } from "./pedals.types"

const zh = (
  key: string,
  params?: Record<string, number | string>,
  fallback?: string
) => translate("zh-CN", key, params, fallback)

const basePedal: Pedal = {
  id: "8",
  slug: "walrus-audio-voyager",
  brand: "Walrus Audio",
  model: "Voyager",
  description: "English Voyager fallback.",
  dailyRate: "40.00",
  depositAmount: "500.00",
  stockCount: 1,
  imageUrl: null,
  imageAlt: "Walrus Audio Voyager pedal",
  assetSource: "pending",
  imageCredit: null,
  imageLicense: null,
  imageLicenseUrl: null,
  imageSourceUrl: null,
  audioPreset: {},
  visualConfig: {},
  isActive: true,
  type: { id: "1", slug: "drive", name: "Drive" },
  toneTags: [],
}

describe("pedal copy", () => {
  it("translates the tuner type into Chinese", () => {
    const tuner: PedalType = { id: "6", slug: "tuner", name: "Tuner" }

    expect(getPedalTypeLabel(tuner, zh)).toBe("调音")
  })

  it.each([
    [basePedal, "温暖、低增益的前级过载，适合为干净音色增加厚度与动态。"],
    [
      {
        ...basePedal,
        id: "9",
        slug: "boss-tu-3-chromatic-tuner",
        brand: "Boss",
        model: "TU-3 Chromatic Tuner",
        description: "English tuner fallback.",
        type: { id: "6", slug: "tuner", name: "Tuner" },
      },
      "带高亮度指针表的缓冲式半音调音器，支持吉他与贝斯调音模式。",
    ],
  ])("uses Chinese product copy for %s", (pedal, description) => {
    expect(getPedalDescription(pedal, zh)).toBe(description)
  })
})
