import { useSyncExternalStore } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarDays } from "lucide-react"

import { ApiError } from "@/api/http"
import { AppLink } from "@/components/AppLink"
import { PageNav } from "@/components/PageNav"
import { Button } from "@/components/ui/button"
import { formatMoney } from "@/features/pedals/pedal-format"
import { useI18n } from "@/i18n/useI18n"
import { subscribeToNavigation } from "@/lib/navigation"

import {
  ADMIN_ORDER_STATUSES,
  getAdminOrderTransitions,
} from "./admin-order-workflow"
import { transitionOrder } from "./api"
import { getOrderStatusLabel } from "./order-copy"
import { AllocatedUnit, ShippingDetails } from "./OrderInfo"
import type {
  AdminOrderTransition,
  AdminOrderSummary,
  OrderStatus,
} from "./orders.types"
import { adminOrderKeys, adminOrdersQueryOptions, orderKeys } from "./queries"

export function AdminOrdersPage({
  accountNavigation,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  onNavigate: (path: string) => void
}) {
  const { locale, t } = useI18n()
  const queryClient = useQueryClient()
  const selectedStatus = useSyncExternalStore(subscribeToNavigation, () => {
    const status = new URLSearchParams(window.location.search).get("status")
    return ADMIN_ORDER_STATUSES.find((value) => value === status) ?? "pending"
  })
  const ordersQuery = useQuery(adminOrdersQueryOptions(selectedStatus))
  const transitionMutation = useMutation({
    mutationFn: ({
      id,
      targetStatus,
    }: {
      id: string
      sourceStatus: OrderStatus
      targetStatus: AdminOrderTransition
    }) => transitionOrder(id, targetStatus),
    onSuccess: (order, { sourceStatus }) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order)
      queryClient.setQueryData<AdminOrderSummary[]>(
        adminOrderKeys.list(sourceStatus),
        (current = []) => current.filter((item) => item.id !== order.id)
      )
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.all })
    },
  })
  function selectStatus(status: OrderStatus) {
    const url = new URL(window.location.href)
    if (status === "pending") url.searchParams.delete("status")
    else url.searchParams.set("status", status)
    window.history.replaceState(null, "", url)
    transitionMutation.reset()
    window.dispatchEvent(new Event("popstate"))
  }
  const errorMessage =
    transitionMutation.error instanceof ApiError &&
    transitionMutation.error.code === "INSUFFICIENT_AVAILABILITY"
      ? t("adminOrders.availabilityConflict")
      : transitionMutation.error instanceof ApiError &&
          transitionMutation.error.code === "INVALID_ORDER_TRANSITION"
        ? t("adminOrders.transitionConflict")
        : t("adminOrders.decisionFailed")
  const transition = (
    order: AdminOrderSummary,
    targetStatus: AdminOrderTransition
  ) => {
    if (
      targetStatus === "cancelled" &&
      !window.confirm(t("adminOrders.cancelPrompt"))
    ) {
      return
    }

    transitionMutation.mutate({
      id: order.id,
      sourceStatus: order.status,
      targetStatus,
    })
  }

  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-4 sm:px-6 lg:px-8">
        <PageNav
          accountNavigation={accountNavigation}
          onNavigate={onNavigate}
        />

        <header className="flex flex-wrap items-end justify-between gap-2 border-b pb-3">
          <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {t("adminOrders.title")}
          </h1>
          {!ordersQuery.isPending && !ordersQuery.isError ? (
            <p className="text-sm text-muted-foreground">
              {t("adminOrders.queueCount", {
                count: ordersQuery.data.length,
                status: getOrderStatusLabel(selectedStatus, t),
              })}
            </p>
          ) : null}
          {selectedStatus === "pending" && (
            <p className="basis-full text-sm leading-6 text-muted-foreground">
              {t("adminOrders.description")}
            </p>
          )}
        </header>

        <div
          aria-label={t("adminOrders.statusFilters")}
          className="flex flex-wrap gap-2"
          role="group"
        >
          {ADMIN_ORDER_STATUSES.map((status) => (
            <Button
              aria-pressed={selectedStatus === status}
              disabled={transitionMutation.isPending}
              key={status}
              onClick={() => selectStatus(status)}
              type="button"
              variant={selectedStatus === status ? "default" : "outline"}
            >
              {getOrderStatusLabel(status, t)}
            </Button>
          ))}
        </div>

        {transitionMutation.isSuccess ? (
          <p
            className="border border-border bg-muted/50 p-3 text-sm"
            role="status"
          >
            {t("adminOrders.transitioned", {
              status: getOrderStatusLabel(transitionMutation.data.status, t),
            })}
          </p>
        ) : null}

        {transitionMutation.isError ? (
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
          <section aria-label={t("adminOrders.queue")} className="grid gap-5">
            {ordersQuery.data.map((order) => {
              const detailPath = `/orders/${order.id}`
              const transitions = getAdminOrderTransitions(order.status)
              const isCurrentTransition =
                transitionMutation.isPending &&
                transitionMutation.variables.id === order.id

              return (
                <article
                  className="grid min-w-0 gap-4 border border-border bg-card p-4 text-card-foreground sm:p-5"
                  key={order.id}
                >
                  <div className="grid min-w-0 gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {order.item.brand}
                        </p>
                        <h2>
                          <AppLink
                            className="mt-1 inline-block text-2xl font-semibold tracking-[-0.025em] underline decoration-foreground/20 underline-offset-4 hover:decoration-foreground"
                            href={detailPath}
                            onNavigate={onNavigate}
                          >
                            {order.item.model}
                          </AppLink>
                        </h2>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {t("orders.orderNumber", { id: order.id })}
                      </span>
                    </div>

                    <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-muted-foreground">
                          {t("adminOrders.customer")}
                        </dt>
                        <dd className="mt-1 font-medium">
                          {order.customerDisplayName}
                        </dd>
                      </div>
                      <div className="max-sm:order-last max-sm:col-span-2">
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
                          {formatMoney(order.totalDueAmount, locale)}
                        </dd>
                      </div>
                    </dl>

                    <ShippingDetails order={order} inline />
                    <AllocatedUnit heading="h3" unit={order.allocatedUnit} />
                  </div>

                  {transitions.length > 0 && (
                    <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
                      {transitions.map((targetStatus) => (
                        <Button
                          className="h-11"
                          disabled={transitionMutation.isPending}
                          key={targetStatus}
                          onClick={() => transition(order, targetStatus)}
                          type="button"
                          variant={
                            targetStatus === "cancelled"
                              ? "destructive"
                              : "default"
                          }
                        >
                          {isCurrentTransition &&
                          transitionMutation.variables.targetStatus ===
                            targetStatus
                            ? t(`adminOrders.actionPending.${targetStatus}`)
                            : t(`adminOrders.action.${targetStatus}`)}
                        </Button>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </section>
        )}
      </div>
    </main>
  )
}
