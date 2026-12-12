import { useQuery } from "@tanstack/react-query"

import { ApiError } from "@/api/http"
import { PageNav } from "@/components/PageNav"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"

import { getOrderStatusLabel } from "./order-copy"
import { AllocatedUnit, ShippingDetails } from "./OrderInfo"
import { OrderTimeline } from "./OrderTimeline"
import { orderDetailQueryOptions } from "./queries"
import { RentalAmounts } from "./RentalAmounts"

export function OrderDetailPage({
  accountNavigation,
  id,
  isAdmin = false,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  id: string
  isAdmin?: boolean
  onNavigate: (path: string) => void
}) {
  const { t } = useI18n()
  const orderQuery = useQuery(orderDetailQueryOptions(id))
  const missing =
    orderQuery.error instanceof ApiError && orderQuery.error.status === 404
  const status = orderQuery.data?.status
  const queuePath =
    status && status !== "pending"
      ? `/admin/orders?status=${status}`
      : "/admin/orders"

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-4 sm:px-6 lg:px-8">
        <PageNav
          accountNavigation={accountNavigation}
          onNavigate={onNavigate}
          backTo={isAdmin ? queuePath : "/orders"}
          label={t(isAdmin ? "orders.backToQueue" : "orders.backToOrders")}
        />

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
              {t(missing ? "orders.missing" : "orders.detailFailed")}
            </p>
            {!missing && (
              <Button
                onClick={() => void orderQuery.refetch()}
                size="sm"
                variant="outline"
              >
                {t("catalog.retry")}
              </Button>
            )}
          </section>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
            <div className="grid min-w-0 gap-5">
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

              <section>
                <p className="mb-3 text-sm text-muted-foreground tabular-nums">
                  {t("orders.period")} · {orderQuery.data.rentalStartDate} –{" "}
                  {orderQuery.data.rentalEndDate}
                </p>
                <RentalAmounts amounts={orderQuery.data} />
              </section>

              {isAdmin && (
                <AllocatedUnit unit={orderQuery.data.allocatedUnit} />
              )}
              <OrderTimeline events={orderQuery.data.events} />
            </div>

            <aside className="grid gap-4 border border-border bg-card p-5 text-card-foreground lg:sticky lg:top-5">
              <div>
                <h2 className="text-lg font-semibold">
                  {t("orders.shippingTitle")}
                </h2>
                {orderQuery.data.status === "pending" && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("orders.shippingNotice")}
                  </p>
                )}
              </div>
              <ShippingDetails order={orderQuery.data} />
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
