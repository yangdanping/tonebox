import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CalendarDays, MapPin, Phone, UserRound } from "lucide-react"

import { ApiError } from "@/api/http"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/useI18n"
import { shouldHandleClientNavigation } from "@/lib/navigation"

import {
  ADMIN_ORDER_STATUSES,
  getAdminOrderTransitions,
} from "./admin-order-workflow"
import { transitionOrder } from "./api"
import { getOrderStatusLabel } from "./order-copy"
import { adminOrderKeys, adminOrdersQueryOptions, orderKeys } from "./queries"
import type {
  AdminOrderTransition,
  OrderDetail,
  OrderStatus,
} from "./orders.types"

export function AdminOrdersPage({
  accountNavigation,
  onNavigate,
}: {
  accountNavigation: React.ReactNode
  onNavigate: (path: string) => void
}) {
  const { locale, t } = useI18n()
  const queryClient = useQueryClient()
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>("pending")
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
      queryClient.setQueryData<OrderDetail[]>(
        adminOrderKeys.list(sourceStatus),
        (current = []) => current.filter((item) => item.id !== order.id)
      )
      void queryClient.invalidateQueries({ queryKey: adminOrderKeys.all })
    },
  })
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "CNY",
  })
  const errorMessage =
    transitionMutation.error instanceof ApiError &&
    transitionMutation.error.code === "INSUFFICIENT_AVAILABILITY"
      ? t("adminOrders.availabilityConflict")
      : transitionMutation.error instanceof ApiError &&
          transitionMutation.error.code === "INVALID_ORDER_TRANSITION"
        ? t("adminOrders.transitionConflict")
        : t("adminOrders.decisionFailed")
  const transition = (
    order: OrderDetail,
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
              {t("adminOrders.queueCount", {
                count: ordersQuery.data.length,
                status: getOrderStatusLabel(selectedStatus, t),
              })}
            </p>
          ) : null}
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
              onClick={() => setSelectedStatus(status)}
              type="button"
              variant={selectedStatus === status ? "secondary" : "outline"}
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
          <section
            aria-label={t("adminOrders.queue")}
            className="grid gap-5"
          >
            {ordersQuery.data.map((order) => {
              const detailPath = `/orders/${order.id}`
              const transitions = getAdminOrderTransitions(order.status)
              const isCurrentTransition =
                transitionMutation.isPending &&
                transitionMutation.variables.id === order.id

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
                        {getOrderStatusLabel(order.status, t)}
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

                    {order.allocatedUnit ? (
                      <section className="border-t border-border pt-4">
                        <h3 className="text-sm font-semibold">
                          {t("orders.allocatedUnit")}
                        </h3>
                        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-muted-foreground">
                              {t("orders.assetTag")}
                            </dt>
                            <dd className="mt-1 font-medium break-all">
                              {order.allocatedUnit.assetTag}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground">
                              {t("orders.serialNumber")}
                            </dt>
                            <dd className="mt-1 font-medium break-all">
                              {order.allocatedUnit.serialNumber ??
                                t("orders.serialNotRecorded")}
                            </dd>
                          </div>
                        </dl>
                      </section>
                    ) : null}
                  </div>

                  <div className="grid content-center gap-3 border-t border-border bg-muted/30 p-5 lg:border-t-0 lg:border-l">
                    {transitions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        {t("adminOrders.terminal")}
                      </p>
                    ) : (
                      transitions.map((targetStatus) => (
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
                      ))
                    )}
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
