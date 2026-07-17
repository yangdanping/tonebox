import { describe, expect, it } from "vitest"

import { formatMoney } from "./pedal-format"

describe("formatMoney", () => {
  it("formats CNY with the active locale and stable cents", () => {
    expect(formatMoney("45.00", "zh-CN")).toBe("¥45.00")
    expect(formatMoney("600.00", "en-US")).toBe("¥600.00")
  })
})
