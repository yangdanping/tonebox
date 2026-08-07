import { requestData, type ApiOptions } from "@/api/http"

import type {
  AdminOrderTransition,
  CreateOrderInput,
  OrderDetail,
  OrderStatus,
} from "./orders.types"

export function createOrder(input: CreateOrderInput, options: ApiOptions = {}) {
  return requestData<OrderDetail>("/orders", {
    ...options,
    json: input,
    method: "POST",
  })
}

export function listOrders(options: ApiOptions = {}) {
  return requestData<OrderDetail[]>("/orders", options)
}

export function getOrder(id: string, options: ApiOptions = {}) {
  return requestData<OrderDetail>(`/orders/${id}`, options)
}

export function listAdminOrders(
  status: OrderStatus = "pending",
  options: ApiOptions = {}
) {
  const query = new URLSearchParams({ status })

  return requestData<OrderDetail[]>(`/admin/orders?${query}`, options)
}

export function transitionOrder(
  id: string,
  status: AdminOrderTransition,
  options: ApiOptions = {}
) {
  return requestData<OrderDetail>(`/admin/orders/${id}/status`, {
    ...options,
    json: { status },
    method: "PATCH",
  })
}
