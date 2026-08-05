import { requestData, type ApiOptions } from "@/api/http"

import type { CreateOrderInput, OrderDetail } from "./orders.types"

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
