export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packing"
  | "shipped"
  | "delivered"
  | "returned"
  | "cancelled"

export type AdminOrderTransition = Exclude<OrderStatus, "pending">

export type CreateOrderInput = {
  pedalId: string
  rentalStartDate: string
  rentalEndDate: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
}

export type OrderEvent = {
  id: string
  type: string
  title: string
  description: string
  createdAt: string
}

export type OrderDetail = {
  id: string
  userId: string
  customerDisplayName: string
  status: OrderStatus
  rentalStartDate: string
  rentalEndDate: string
  rentalDays: number
  subtotalAmount: string
  depositAmount: string
  totalDueAmount: string
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  createdAt: string
  updatedAt: string
  allocatedUnit?: {
    assetTag: string
    serialNumber: string | null
  } | null
  item: {
    pedalId: string
    brand: string
    model: string
    dailyRate: string
    depositAmount: string
    quantity: number
  }
  events: OrderEvent[]
}

export type CustomerOrderSummary = Pick<
  OrderDetail,
  | "id"
  | "status"
  | "rentalStartDate"
  | "rentalEndDate"
  | "rentalDays"
  | "totalDueAmount"
> & { item: Pick<OrderDetail["item"], "pedalId" | "brand" | "model"> }

export type AdminOrderSummary = CustomerOrderSummary &
  Pick<
    OrderDetail,
    | "customerDisplayName"
    | "shippingName"
    | "shippingPhone"
    | "shippingAddress"
    | "allocatedUnit"
  >
