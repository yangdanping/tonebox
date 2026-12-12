import { formatMoney } from "@/features/pedals/pedal-format"
import { useI18n } from "@/i18n/useI18n"

import type { OrderDetail } from "./orders.types"

type Amounts = Pick<
  OrderDetail,
  "rentalDays" | "subtotalAmount" | "depositAmount" | "totalDueAmount"
>

export function RentalAmounts({ amounts }: { amounts: Amounts }) {
  const { locale, t } = useI18n()
  return (
    <dl className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-3 border-y py-3 text-sm tabular-nums">
      <div>
        <dt className="text-muted-foreground">{t("orders.rentalDays")}</dt>
        <dd className="mt-1 font-medium">
          {t("orders.days", { count: amounts.rentalDays })}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{t("orders.rent")}</dt>
        <dd className="mt-1 font-medium">
          {formatMoney(amounts.subtotalAmount, locale)}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">{t("orders.deposit")}</dt>
        <dd className="mt-1 font-medium">
          {formatMoney(amounts.depositAmount, locale)}
        </dd>
      </div>
      <div>
        <dt className="font-medium">{t("orders.totalDue")}</dt>
        <dd className="mt-1 text-lg font-semibold">
          {formatMoney(amounts.totalDueAmount, locale)}
        </dd>
      </div>
    </dl>
  )
}
