import type { CreateOrderInput } from "./orders.types"

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000

function readUtcDay(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null
  }

  const parsed = new Date(`${date}T00:00:00.000Z`)

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  ) {
    return null
  }

  return parsed.getTime()
}

function parseMoneyToCents(money: string) {
  if (!/^\d+\.\d{2}$/.test(money)) {
    return null
  }

  const [whole, fraction] = money.split(".") as [string, string]

  return BigInt(whole) * 100n + BigInt(fraction)
}

function formatMoney(cents: bigint) {
  return `${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`
}

export function getBusinessDate(now: Date, timeZone = "Asia/Shanghai") {
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(now)
  const values = new Map(parts.map((part) => [part.type, part.value]))

  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`
}

export function calculateOrderPreview(
  dailyRate: string,
  depositAmount: string,
  startDate: string,
  endDate: string
) {
  const start = readUtcDay(startDate)
  const end = readUtcDay(endDate)
  const dailyRateCents = parseMoneyToCents(dailyRate)
  const depositCents = parseMoneyToCents(depositAmount)

  if (
    start === null ||
    end === null ||
    end < start ||
    dailyRateCents === null ||
    depositCents === null
  ) {
    return null
  }

  const rentalDays = Math.floor((end - start) / MILLISECONDS_PER_DAY) + 1
  const subtotalCents = dailyRateCents * BigInt(rentalDays)

  return {
    rentalDays,
    subtotalAmount: formatMoney(subtotalCents),
    depositAmount: formatMoney(depositCents),
    totalDueAmount: formatMoney(subtotalCents + depositCents),
  }
}

type FieldErrors = Partial<
  Record<keyof Omit<CreateOrderInput, "pedalId">, string>
>

export function validateRentalRequest(
  input: CreateOrderInput,
  today: string
): FieldErrors {
  const errors: FieldErrors = {}
  const start = readUtcDay(input.rentalStartDate)
  const end = readUtcDay(input.rentalEndDate)

  if (start === null) {
    errors.rentalStartDate = "orders.validation.startRequired"
  } else if (input.rentalStartDate < today) {
    errors.rentalStartDate = "orders.validation.startPast"
  }

  if (end === null) {
    errors.rentalEndDate = "orders.validation.endRequired"
  } else if (start !== null && end < start) {
    errors.rentalEndDate = "orders.validation.endBeforeStart"
  }

  const nameLength = input.shippingName.trim().length
  if (nameLength === 0 || nameLength > 80) {
    errors.shippingName = "orders.validation.shippingName"
  }

  const phoneLength = input.shippingPhone.trim().length
  if (phoneLength < 6 || phoneLength > 30) {
    errors.shippingPhone = "orders.validation.shippingPhone"
  }

  const addressLength = input.shippingAddress.trim().length
  if (addressLength < 5 || addressLength > 300) {
    errors.shippingAddress = "orders.validation.shippingAddress"
  }

  return errors
}
