import { MapPin, Phone, UserRound } from "lucide-react"

import { useI18n } from "@/i18n/useI18n"

import type { OrderDetail } from "./orders.types"

export function ShippingDetails({
  order,
  inline = false,
}: {
  order: Pick<OrderDetail, "shippingName" | "shippingPhone" | "shippingAddress">
  inline?: boolean
}) {
  const { t } = useI18n()
  return (
    <dl
      className={
        inline
          ? "grid gap-3 border-t pt-4 text-sm sm:grid-cols-3"
          : "grid gap-3 text-sm"
      }
    >
      {(
        [
          [UserRound, t("orders.shippingName"), order.shippingName],
          [Phone, t("orders.shippingPhone"), order.shippingPhone],
          [MapPin, t("orders.shippingAddress"), order.shippingAddress],
        ] as const
      ).map(([Icon, label, value]) => (
        <div className="flex min-w-0 items-start gap-2" key={label}>
          <dt>
            <Icon
              aria-hidden="true"
              className="mt-0.5 size-4 text-muted-foreground"
            />
            <span className="sr-only">{label}</span>
          </dt>
          <dd className="min-w-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function AllocatedUnit({
  unit,
  heading: Heading = "h2",
}: {
  unit: OrderDetail["allocatedUnit"]
  heading?: "h2" | "h3"
}) {
  const { t } = useI18n()
  if (!unit) return null

  return (
    <section className="border-t pt-4 text-sm">
      <Heading className="font-semibold">{t("orders.allocatedUnit")}</Heading>
      <dl className="mt-2 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-muted-foreground">{t("orders.assetTag")}</dt>
          <dd className="mt-1 font-medium">{unit.assetTag}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("orders.serialNumber")}</dt>
          <dd className="mt-1 font-medium">
            {unit.serialNumber ?? t("orders.serialNotRecorded")}
          </dd>
        </div>
      </dl>
    </section>
  )
}
