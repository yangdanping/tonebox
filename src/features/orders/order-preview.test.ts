import { describe, expect, it } from "vitest"

import {
  calculateOrderPreview,
  getBusinessDate,
  validateRentalRequest,
} from "./order-preview"

describe("order preview", () => {
  it("calculates an inclusive integer-cent preview", () => {
    expect(
      calculateOrderPreview("45.00", "600.00", "2026-08-05", "2026-08-07")
    ).toEqual({
      rentalDays: 3,
      subtotalAmount: "135.00",
      depositAmount: "600.00",
      totalDueAmount: "735.00",
    })
  })

  it.each([
    ["", "2026-08-07"],
    ["2026-08-08", "2026-08-07"],
    ["2026-02-30", "2026-03-01"],
  ])("returns no preview for an incomplete or invalid period", (start, end) => {
    expect(calculateOrderPreview("45.00", "600.00", start, end)).toBeNull()
  })

  it("uses the explicit Shanghai business date", () => {
    expect(getBusinessDate(new Date("2026-08-04T16:00:00.000Z"))).toBe(
      "2026-08-05"
    )
  })

  it("returns field errors without mutating the submitted values", () => {
    const input = {
      pedalId: "1",
      rentalStartDate: "2026-08-04",
      rentalEndDate: "2026-08-03",
      shippingName: "",
      shippingPhone: "123",
      shippingAddress: "短",
    }

    expect(validateRentalRequest(input, "2026-08-05")).toEqual({
      rentalStartDate: "orders.validation.startPast",
      rentalEndDate: "orders.validation.endBeforeStart",
      shippingName: "orders.validation.shippingName",
      shippingPhone: "orders.validation.shippingPhone",
      shippingAddress: "orders.validation.shippingAddress",
    })
    expect(input.shippingPhone).toBe("123")
  })
})
