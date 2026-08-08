import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, MapPin, Phone, UserRound } from "lucide-react"

import { buttonVariants, Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"
import { cn } from "@/lib/utils"

import { getOrderEventTitle, getOrderStatusLabel } from "./order-copy"
import { orderDetailQueryOptions } from "./queries"

export function OrderDetailPage({
  accountNavigation,
  id,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  id: string
  onNavigate: (path: string) => void
}) {
  const { locale, t } = useI18n()
  const orderQuery = useQuery(orderDetailQueryOptions(id))
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  })

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            className={cn(buttonVariants({ variant: "ghost" }), "w-fit")}
            href="/orders"
            onClick={(event) => {
              if (!shouldHandleClientNavigation(event)) return
              event.preventDefault()
              onNavigate("/orders")
            }}
          >
            <ArrowLeft aria-hidden="true" />
            {t("orders.backToOrders")}
          </a>
          {accountNavigation}
        </div>

        {orderQuery.isPending ? (
          <section
            aria-label={t("orders.loadingDetail")}
            className="grid gap-4"
            role="status"
          >
            <div className="h-12 w-2/3 animate-pulse bg-muted motion-reduce:animate-none" />
            <div className="h-64 animate-pulse border border-border bg-muted motion-reduce:animate-none" />
          </section>
        ) : orderQuery.isError ? (
          <section
            className="grid justify-items-start gap-3 border border-destructive/30 bg-destructive/10 p-4"
            role="alert"
          >
            <p className="text-sm text-destructive">
              {t("orders.detailFailed")}
            </p>
            <Button
              onClick={() => void orderQuery.refetch()}
              size="sm"
              variant="outline"
            >
              {t("catalog.retry")}
            </Button>
          </section>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <div className="grid gap-8">
              <header>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-border bg-muted px-2 py-1 text-xs font-medium">
                    {getOrderStatusLabel(orderQuery.data.status, t)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t("orders.orderNumber", { id: orderQuery.data.id })}
                  </span>
                </div>
                <p className="mt-5 text-sm font-medium text-muted-foreground">
                  {orderQuery.data.item.brand}
                </p>
                <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                  {orderQuery.data.item.model}
                </h1>
              </header>

              <dl className="grid grid-cols-2 border border-border sm:grid-cols-4">
                {[
                  [
                    t("orders.period"),
                    `${orderQuery.data.rentalStartDate} – ${orderQuery.data.rentalEndDate}`,
                  ],
                  [
                    t("orders.rentalDays"),
                    t("orders.days", { count: orderQuery.data.rentalDays }),
                  ],
                  [
                    t("orders.rent"),
                    money.format(Number(orderQuery.data.subtotalAmount)),
                  ],
                  [
                    t("orders.totalDue"),
                    money.format(Number(orderQuery.data.totalDueAmount)),
                  ],
                ].map(([label, value]) => (
                  <div
                    className="border-r border-b border-border p-4 last:border-r-0 sm:border-b-0"
                    key={label}
                  >
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-medium break-words tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              {orderQuery.data.allocatedUnit ? (
                <section className="border border-border bg-card p-5 text-card-foreground">
                  <h2 className="text-lg font-semibold">
                    {t("orders.allocatedUnit")}
                  </h2>
                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">
                        {t("orders.assetTag")}
                      </dt>
                      <dd className="mt-1 font-medium break-all">
                        {orderQuery.data.allocatedUnit.assetTag}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        {t("orders.serialNumber")}
                      </dt>
                      <dd className="mt-1 font-medium break-all">
                        {orderQuery.data.allocatedUnit.serialNumber ??
                          t("orders.serialNotRecorded")}
                      </dd>
                    </div>
                  </dl>
                </section>
              ) : null}

              <section>
                <h2 className="text-lg font-semibold">
                  {t("orders.timeline")}
                </h2>
                <ol className="mt-4 border-t border-border">
                  {orderQuery.data.events.map((event) => (
                    <li
                      className="grid gap-1 border-b border-border py-4 sm:grid-cols-[10rem_minmax(0,1fr)]"
                      key={event.id}
                    >
                      <time
                        className="text-sm text-muted-foreground"
                        dateTime={event.createdAt}
                      >
                        {new Intl.DateTimeFormat(locale, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }).format(new Date(event.createdAt))}
                      </time>
                      <div>
                        <p className="font-medium">
                          {getOrderEventTitle(event, t)}
                        </p>
                        {event.description ? (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {event.description}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </div>

            <aside className="grid gap-4 border border-border bg-card p-5 text-card-foreground lg:sticky lg:top-5">
              <div>
                <h2 className="text-lg font-semibold">
                  {t("orders.shippingTitle")}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("orders.shippingNotice")}
                </p>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <UserRound
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>{orderQuery.data.shippingName}</span>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <Phone aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span>{orderQuery.data.shippingPhone}</span>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <span className="break-words">
                  {orderQuery.data.shippingAddress}
                </span>
              </div>
              <dl className="border-t border-border pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    {t("orders.deposit")}
                  </dt>
                  <dd className="font-medium tabular-nums">
                    {money.format(Number(orderQuery.data.depositAmount))}
                  </dd>
                </div>
              </dl>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
