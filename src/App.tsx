import * as React from "react"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

import { resolveAppRoute } from "@/app-routes"
import { AuthNavigation } from "@/features/auth/AuthNavigation"
import { LoginPage } from "@/features/auth/LoginPage"
import { currentUserQueryOptions } from "@/features/auth/queries"
import type { AuthRole, AuthUser } from "@/features/auth/auth.types"
import { AdminInventoryPage } from "@/features/inventory/AdminInventoryPage"
import { AdminOrdersPage } from "@/features/orders/AdminOrdersPage"
import { OrderDetailPage } from "@/features/orders/OrderDetailPage"
import { OrdersPage } from "@/features/orders/OrdersPage"
import { CatalogPage } from "@/features/pedals/CatalogPage"
import { PedalDetailPage } from "@/features/pedals/PedalDetailPage"
import { LocaleProvider } from "@/i18n/LocaleProvider"
import { useI18n } from "@/i18n/useI18n"

export function App() {
  return (
    <LocaleProvider>
      <AppRoutes />
    </LocaleProvider>
  )
}

function AppRoutes() {
  const { t } = useI18n()
  const [path, setPath] = React.useState(() => window.location.pathname)
  const currentUserQuery = useQuery(currentUserQueryOptions())

  React.useEffect(() => {
    const handlePopState = () => setPath(window.location.pathname)

    window.addEventListener("popstate", handlePopState)

    return () => {
      window.removeEventListener("popstate", handlePopState)
    }
  }, [])

  const navigate = React.useCallback((nextPath: string) => {
    window.history.pushState(null, "", nextPath)
    setPath(window.location.pathname)
  }, [])

  const route = resolveAppRoute(path)
  const defaultAccountNavigation = (
    <AuthNavigation
      isLoading={currentUserQuery.isPending}
      onNavigate={navigate}
      user={currentUserQuery.data ?? null}
    />
  )
  const overlayAccountNavigation = (
    <AuthNavigation
      appearance="overlay"
      isLoading={currentUserQuery.isPending}
      onNavigate={navigate}
      user={currentUserQuery.data ?? null}
    />
  )

  let page: React.ReactNode

  switch (route.name) {
    case "catalog":
      page = (
        <CatalogPage
          accountNavigation={overlayAccountNavigation}
          onNavigate={navigate}
        />
      )
      break
    case "pedal-detail":
      page = (
        <PedalDetailPage
          accountNavigation={defaultAccountNavigation}
          currentUser={currentUserQuery.data ?? null}
          id={route.id}
          isAuthLoading={currentUserQuery.isPending}
          key={route.id}
          onNavigate={navigate}
        />
      )
      break
    case "login":
      page = <LoginPage onNavigate={navigate} />
      break
    case "orders":
      page = (
        <ProtectedRoute
          currentUserQuery={currentUserQuery}
          onNavigate={navigate}
          role="customer"
        >
          <OrdersPage
            accountNavigation={defaultAccountNavigation}
            onNavigate={navigate}
          />
        </ProtectedRoute>
      )
      break
    case "order-detail":
      page = (
        <ProtectedRoute
          currentUserQuery={currentUserQuery}
          onNavigate={navigate}
        >
          <OrderDetailPage
            accountNavigation={defaultAccountNavigation}
            id={route.id}
            onNavigate={navigate}
          />
        </ProtectedRoute>
      )
      break
    case "admin-orders":
      page = (
        <ProtectedRoute
          currentUserQuery={currentUserQuery}
          onNavigate={navigate}
          role="admin"
        >
          <AdminOrdersPage
            accountNavigation={defaultAccountNavigation}
            onNavigate={navigate}
          />
        </ProtectedRoute>
      )
      break
    case "admin-inventory":
      page = (
        <ProtectedRoute
          currentUserQuery={currentUserQuery}
          onNavigate={navigate}
          role="admin"
        >
          <AdminInventoryPage accountNavigation={defaultAccountNavigation} />
        </ProtectedRoute>
      )
      break
    case "not-found":
      page = (
        <RoutePlaceholder
          accountNavigation={defaultAccountNavigation}
          title={t("routes.notFound")}
        />
      )
      break
  }

  return (
    <>
      <a
        className="fixed top-3 left-3 z-50 -translate-y-20 bg-foreground px-4 py-2 text-sm font-medium text-background transition-transform duration-150 focus-visible:translate-y-0 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
        href="#main-content"
      >
        {t("a11y.skipToContent")}
      </a>
      {page}
    </>
  )
}

function ProtectedRoute({
  children,
  currentUserQuery,
  onNavigate,
  role,
}: {
  children: React.ReactNode
  currentUserQuery: UseQueryResult<AuthUser | null>
  onNavigate: (path: string) => void
  role?: AuthRole
}) {
  const { t } = useI18n()
  const user = currentUserQuery.data ?? null
  const shouldRedirect = currentUserQuery.isSuccess && user === null

  React.useEffect(() => {
    if (!shouldRedirect) {
      return
    }

    const returnTo = `${window.location.pathname}${window.location.search}`
    onNavigate(`/login?${new URLSearchParams({ returnTo })}`)
  }, [onNavigate, shouldRedirect])

  if (currentUserQuery.isPending || shouldRedirect) {
    return <RoutePlaceholder title={t("auth.checkingSession")} />
  }

  if (currentUserQuery.isError) {
    return <RoutePlaceholder title={t("auth.sessionFailed")} />
  }

  if (role && user?.role !== role) {
    return <RoutePlaceholder title={t("auth.forbidden")} />
  }

  return children
}

function RoutePlaceholder({
  accountNavigation,
  title,
}: {
  accountNavigation?: React.ReactNode
  title: string
}) {
  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto flex max-w-6xl items-center justify-end px-4 py-4 sm:px-6 lg:px-8">
        {accountNavigation}
      </div>
      <div className="grid min-h-[70svh] place-items-center px-4">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      </div>
    </main>
  )
}

export default App
