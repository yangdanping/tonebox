import type { Translate } from "@/i18n/translation"

import type { OrderEvent, OrderStatus } from "./orders.types"

export function getOrderStatusLabel(status: OrderStatus, t: Translate) {
  return t(`orders.status.${status}`, undefined, status)
}

export function getOrderEventTitle(event: OrderEvent, t: Translate) {
  return t(`orders.event.${event.type}`, undefined, event.title)
}
