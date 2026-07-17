import type { Locale } from "@/i18n/translation"

const currencyFormatters = new Map<Locale, Intl.NumberFormat>()

export function formatMoney(value: string, locale: Locale) {
  let formatter = currencyFormatters.get(locale)

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "CNY",
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    currencyFormatters.set(locale, formatter)
  }

  return formatter.format(Number(value))
}
