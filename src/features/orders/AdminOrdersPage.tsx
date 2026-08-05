import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarDays, MapPin, Phone, UserRound } from "lucide-react"

import { ApiError } from "@/api/http"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"

import { transitionOrder } from "./api"
import { adminOrderKeys, adminOrdersQueryOptions, orderKeys } from "./queries"
import type { OrderDetail, PendingOrderDecision } from "./orders.types"

export function AdminOrdersPage({
  accountNavigation,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  onNavigate: (path: string) => void
}) {
  const { locale, t } = useI18n()
  const queryClient = useQueryClient()
  const ordersQuery = useQuery(adminOrdersQueryOptions("pending"))
  const decisionMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: PendingOrderDecision
    }) => transitionOrder(id, status),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      queryClient.setQueryData<OrderDetail[]>(
        adminOrderKeys.list("pending"),
        (current = []) => current.filter((item) => item.id !== order.id)
      )
    },
  })
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  })
  const errorMessage =
    decisionMutation.error instanceof ApiError &&
    decisionMutation.error.code === "INSUFFICIENT_AVAILABILITY"
      ? t("adminOrders.availabilityConflict")
      : decisionMutation.error instanceof ApiError &&
          decisionMutation.error.code === "INVALID_ORDER_TRANSITION"
        ? t("adminOrders.transitionConflict")
        : t("adminOrders.decisionFailed")
  const decide = (id: string, status: PendingOrderDecision) => {
    if (
      status === "cancelled" &&
      !window.confirm(t("adminOrders.cancelPrompt"))
    ) {
      return
    }

    decisionMutation.mutate({ id, status })
  }

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex min-h-8 items-center justify-end">
          {accountNavigation}
        </div>

        <header className="grid gap-3 border-b border-border pb-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t("adminOrders.eyebrow")}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {t("adminOrders.title")}
            </h1>
            <p className="mt-3 max-w-[65ch] leading-7 text-muted-foreground">
              {t("adminOrders.description")}
            </p>
          </div>
          {!ordersQuery.isPending && !ordersQuery.isError ? (
            <p className="text-sm text-muted-foreground">
              {t("adminOrders.pendingCount", {
                count: ordersQuery.data.length,
              })}
            </p>
          ) : null}
        </header>

        {decisionMutation.isSuccess ? (
          <p
            className="border border-border bg-muted/50 p-3 text-sm"
            role="status"
          >
            {decisionMutation.data.status === "confirmed"
              ? t("adminOrders.confirmed")
              : t("adminOrders.cancelled")}
          </p>
        ) : null}

        {decisionMutation.isError ? (
          <p
            className="border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        {ordersQuery.isPending ? (
          <section
            aria-label={t("adminOrders.loading")}
            className="grid gap-4"
            role="status"
          >
            {[0, 1].map((item) => (
              <div
                className="h-72 animate-pulse border border-border bg-muted motion-reduce:animate-none"
                key={item}
              />
            ))}
          </section>
        ) : ordersQuery.isError ? (
          <section
            className="grid justify-items-start gap-3 border border-destructive/30 bg-destructive/10 p-4"
            role="alert"
          >
            <p className="text-sm text-destructive">
              {t("adminOrders.loadFailed")}
            </p>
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
                {t("adminOrders.emptyTitle")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("adminOrders.emptyDescription")}
              </p>
            </div>
          </section>
        ) : (
          <section
            aria-label={t("adminOrders.pendingQueue")}
            className="grid gap-5"
          >
            {ordersQuery.data.map((order) => {
              const detailPath = `/orders/${order.id}`
              const isCurrentDecision =
                decisionMutation.isPending &&
                decisionMutation.variables.id === order.id

              return (
                <article
                  className="grid border border-border bg-card text-card-foreground lg:grid-cols-[minmax(0,1fr)_18rem]"
                  key={order.id}
                >
                  <div className="grid gap-5 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {order.item.brand}
                        </p>
                        <a
                          className="mt-1 inline-block text-2xl font-semibold tracking-[-0.025em] underline decoration-foreground/20 underline-offset-4 hover:decoration-foreground"
                          href={detailPath}
                          onClick={(event) => {
                            if (!shouldHandleClientNavigation(event)) return
                            event.preventDefault()
                            onNavigate(detailPath)
                          }}
                        >
                          {order.item.model}
                        </a>
                      </div>
                      <span className="border border-border bg-muted px-2 py-1 text-xs font-medium">
                        {t("orders.status.pending")}
                      </span>
                    </div>

                    <dl className="grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-muted-foreground">
                          {t("adminOrders.customer")}
                        </dt>
                        <dd className="mt-1 font-medium">
                          {order.customerDisplayName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">
                          {t("orders.period")}
                        </dt>
                        <dd className="mt-1 flex items-start gap-2 font-medium">
                          <CalendarDays
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0"
                          />
                          <span>
                            {order.rentalStartDate} – {order.rentalEndDate}
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground">
                          {t("orders.totalDue")}
                        </dt>
                        <dd className="mt-1 font-medium tabular-nums">
                          {money.format(Number(order.totalDueAmount))}
                        </dd>
                      </div>
                    </dl>

                    <div className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-3">
                      <p className="flex items-start gap-2">
                        <UserRound
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span>{order.shippingName}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Phone
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span>{order.shippingPhone}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0"
                        />
                        <span className="break-words">
                          {order.shippingAddress}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="grid content-center gap-3 border-t border-border bg-muted/30 p-5 lg:border-t-0 lg:border-l">
                    <Button
                      className="h-11"
                      disabled={decisionMutation.isPending}
                      onClick={() => decide(order.id, "confirmed")}
                      type="button"
                    >
                      {isCurrentDecision &&
                      decisionMutation.variables.status === "confirmed"
                        ? t("adminOrders.confirming")
                        : t("adminOrders.confirm")}
                    </Button>
                    <Button
                      className="h-11"
                      disabled={decisionMutation.isPending}
                      onClick={() => decide(order.id, "cancelled")}
                      type="button"
                      variant="destructive"
                    >
                      {isCurrentDecision &&
                      decisionMutation.variables.status === "cancelled"
                        ? t("adminOrders.cancelling")
                        : t("adminOrders.cancel")}
                    </Button>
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
