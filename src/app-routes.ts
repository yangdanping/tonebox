export type AppRoute =
  | { name: "catalog" }
  | { name: "pedal-detail"; id: string }
  | { name: "login" }
  | { name: "orders" }
  | { name: "order-detail"; id: string }
  | { name: "admin-orders" }
  | { name: "admin-inventory" }
  | { name: "not-found" }

const POSTGRES_BIGINT_MAX = 9_223_372_036_854_775_807n

function readPositiveBigint(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) {
    return null
  }

  const parsed = BigInt(value)

  return parsed > 0n && parsed <= POSTGRES_BIGINT_MAX ? value : null
}

export function resolveAppRoute(pathname: string): AppRoute {
  if (pathname === "/") {
    return { name: "catalog" }
  }

  if (pathname === "/login") {
    return { name: "login" }
  }

  if (pathname === "/orders") {
    return { name: "orders" }
  }

  if (pathname === "/admin/orders") {
    return { name: "admin-orders" }
  }

  if (pathname === "/admin/inventory") {
    return { name: "admin-inventory" }
  }

  const pedalMatch = /^\/pedals\/([^/]+)$/.exec(pathname)
  const pedalId = readPositiveBigint(pedalMatch?.[1])

  if (pedalId) {
    return { name: "pedal-detail", id: pedalId }
  }

  const orderMatch = /^\/orders\/([^/]+)$/.exec(pathname)
  const orderId = readPositiveBigint(orderMatch?.[1])

  if (orderId) {
    return { name: "order-detail", id: orderId }
  }

  return { name: "not-found" }
}
