import type { AdminOrderTransition, OrderStatus } from "./orders.types"

export const ADMIN_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packing",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const satisfies readonly OrderStatus[]

const transitions: Record<
  OrderStatus,
  readonly AdminOrderTransition[]
> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["packing"],
  packing: ["shipped"],
  shipped: ["delivered"],
  delivered: ["returned"],
  returned: [],
  cancelled: [],
}

export function getAdminOrderTransitions(status: OrderStatus) {
  return transitions[status]
}
