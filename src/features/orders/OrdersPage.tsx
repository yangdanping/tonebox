import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, CalendarDays } from "lucide-react"

import { buttonVariants, Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"
import { cn } from "@/lib/utils"

import { getOrderStatusLabel } from "./order-copy"
import { ordersListQueryOptions } from "./queries"

export function OrdersPage({
  accountNavigation,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  onNavigate: (path: string) => void
}) {
  const { locale, t } = useI18n()
  const ordersQuery = useQuery(ordersListQueryOptions())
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
            href="/"
            onClick={(event) => {
              if (!shouldHandleClientNavigation(event)) return
              event.preventDefault()
              onNavigate("/")
            }}
          >
            <ArrowLeft aria-hidden="true" />
            {t("orders.backToCatalog")}
          </a>
          {accountNavigation}
        </div>

        <header>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {t("orders.myOrdersTitle")}
          </h1>
          <p className="mt-3 max-w-[65ch] leading-7 text-muted-foreground">
            {t("orders.myOrdersDescription")}
          </p>
        </header>

        {ordersQuery.isPending ? (
          <div
            aria-label={t("orders.loading")}
            className="grid gap-3"
            role="status"
          >
            {[0, 1].map((item) => (
              <div
                className="h-32 animate-pulse border border-border bg-muted motion-reduce:animate-none"
                key={item}
              />
            ))}
          </div>
        ) : ordersQuery.isError ? (
          <section
            className="grid justify-items-start gap-3 border border-destructive/30 bg-destructive/10 p-4"
            role="alert"
          >
            <p className="text-sm text-destructive">{t("orders.loadFailed")}</p>
            <Button
              onClick={() => void ordersQuery.refetch()}
              size="sm"
              variant="outline"
            >
              {t("catalog.retry")}
            </Button>
          </section>
        ) : ordersQuery.data.length === 0 ? (
          <section className="grid min-h-64 place-items-center border border-dashed border-border p-6 text-center">
            <div className="max-w-sm">
              <h2 className="text-lg font-semibold">
                {t("orders.emptyTitle")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("orders.emptyDescription")}
              </p>
            </div>
          </section>
        ) : (
          <section
            aria-label={t("orders.myOrdersTitle")}
            className="grid border-t border-border"
          >
            {ordersQuery.data.map((order) => {
              const path = `/orders/${order.id}`

              return (
                <article
                  className="grid gap-4 border-b border-border py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  key={order.id}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="border border-border bg-muted px-2 py-1 text-xs font-medium">
                        {getOrderStatusLabel(order.status, t)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t("orders.orderNumber", { id: order.id })}
                      </span>
                    </div>
                    <a
                      className="mt-3 inline-block text-xl font-semibold underline decoration-foreground/20 underline-offset-4 hover:decoration-foreground"
                      href={path}
                      onClick={(event) => {
                        if (!shouldHandleClientNavigation(event)) return
                        event.preventDefault()
                        onNavigate(path)
                      }}
                    >
                      {order.item.brand} {order.item.model}
                    </a>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarDays aria-hidden="true" className="size-4" />
                      {order.rentalStartDate} – {order.rentalEndDate} ·{" "}
                      {t("orders.days", { count: order.rentalDays })}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs text-muted-foreground">
                      {t("orders.totalDue")}
                    </p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">
                      {money.format(Number(order.totalDueAmount))}
                    </p>
                  </div>
                </article>
              )
            })}
          </section>
        )}
      </div>
    </main>
  )
}
