import { resolveAppRoute, type AppRoute } from "@/app-routes"

import type { AuthRole } from "./auth.types"

const ROLE_WORKSPACE: Record<AuthRole, string> = {
  admin: "/admin/orders",
  customer: "/orders",
}

function canAccessRoute(role: AuthRole, route: AppRoute) {
  switch (route.name) {
    case "catalog":
    case "pedal-detail":
    case "order-detail":
      return true
    case "orders":
      return role === "customer"
    case "admin-orders":
    case "admin-inventory":
      return role === "admin"
    case "login":
    case "not-found":
      return false
  }
}

export function resolvePostLoginDestination(
  returnTo: string | null,
  role: AuthRole,
  origin: string
) {
  const fallback = ROLE_WORKSPACE[role]

  if (
    !returnTo?.startsWith("/") ||
    returnTo.startsWith("//") ||
    returnTo.includes("\\")
  ) {
    return fallback
  }

  try {
    const target = new URL(returnTo, origin)
    const route = resolveAppRoute(target.pathname)

    if (target.origin !== origin || !canAccessRoute(role, route)) {
      return fallback
    }

    return `${target.pathname}${target.search}${target.hash}`
  } catch {
    return fallback
  }
}
