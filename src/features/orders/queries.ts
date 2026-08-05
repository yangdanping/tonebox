import { queryOptions } from "@tanstack/react-query"

import { getOrder, listAdminOrders, listOrders } from "./api"
import type { OrderStatus } from "./orders.types"

const ORDER_STALE_TIME_MS = 10_000

export const orderKeys = {
  all: ["orders"] as const,
  list() {
    return ["orders", "list"] as const
  },
  detail(id: string) {
    return ["orders", "detail", id] as const
  },
}

export const adminOrderKeys = {
  all: ["admin-orders"] as const,
  list(status: OrderStatus) {
    return ["admin-orders", "list", status] as const
  },
}

export function ordersListQueryOptions() {
  return queryOptions({
    queryKey: orderKeys.list(),
    queryFn: ({ signal }) => listOrders({ signal }),
    staleTime: ORDER_STALE_TIME_MS,
  })
}

export function orderDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: orderKeys.detail(id),
    queryFn: ({ signal }) => getOrder(id, { signal }),
    staleTime: ORDER_STALE_TIME_MS,
  })
}

export function adminOrdersQueryOptions(status: OrderStatus = "pending") {
  return queryOptions({
    queryKey: adminOrderKeys.list(status),
    queryFn: ({ signal }) => listAdminOrders(status, { signal }),
    staleTime: ORDER_STALE_TIME_MS,
  })
}
