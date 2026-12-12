import * as React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { resolveAppRoute } from "@/app-routes"
import { AppLink } from "@/components/AppLink"
import { Button, buttonVariants } from "@/components/ui/button"
import { AuthNavigation } from "@/features/auth/AuthNavigation"
import { LoginPage } from "@/features/auth/LoginPage"
import {
  canAccessRoute,
  resolvePostLoginDestination,
} from "@/features/auth/post-login-navigation"
import { currentUserQueryOptions, watchSession } from "@/features/auth/queries"
import { AdminInventoryPage } from "@/features/inventory/AdminInventoryPage"
import { AdminOrdersPage } from "@/features/orders/AdminOrdersPage"
import { OrderDetailPage } from "@/features/orders/OrderDetailPage"
import { OrdersPage } from "@/features/orders/OrdersPage"
import { CatalogPage } from "@/features/pedals/CatalogPage"
import { PedalDetailPage } from "@/features/pedals/PedalDetailPage"
import { LocaleProvider } from "@/i18n/LocaleProvider"
import { useI18n } from "@/i18n/useI18n"
import {
  loginPath,
  navigate,
  preserveLocale,
  subscribeToNavigation,
} from "@/lib/navigation"

export function App() {
  return (
    <LocaleProvider>
      <AppRoutes />
    </LocaleProvider>
  )
}

function AppRoutes() {
  const { t } = useI18n()
  const path = React.useSyncExternalStore(
    subscribeToNavigation,
    () => window.location.pathname
  )
  const client = useQueryClient()
  React.useEffect(() => watchSession(client), [client])
  const session = useQuery(currentUserQueryOptions())
  const user = session.data ?? null
  const route = resolveAppRoute(path)

  const protectedPage =
    route.name === "orders" ||
    route.name === "order-detail" ||
    route.name === "admin-orders" ||
    route.name === "admin-inventory"
  const redirect =
    protectedPage && session.isSuccess && !user
      ? loginPath()
      : route.name === "login" && user
        ? resolvePostLoginDestination(
            new URLSearchParams(window.location.search).get("returnTo"),
            user.role,
            window.location.origin
          )
        : null

  React.useEffect(() => {
    if (redirect) navigate(preserveLocale(redirect), true)
  }, [redirect])

  const title = {
    catalog: "",
    "pedal-detail": t("routes.pedalDetail"),
    login: t("routes.login"),
    orders: t("routes.orders"),
    "order-detail": t("routes.orderDetail"),
    "admin-orders": t("routes.adminOrders"),
    "admin-inventory": t("routes.adminInventory"),
    "not-found": t("routes.notFound"),
  }[route.name]

  React.useEffect(() => {
    document.title = title ? `${title} · ToneBox` : "ToneBox"
  }, [title])

  const accountNavigation = (
    <AuthNavigation
      isLoading={session.isPending}
      onNavigate={navigate}
      user={user}
    />
  )
  const pageProps = { accountNavigation, onNavigate: navigate }

  function renderPage() {
    if (
      redirect ||
      ((protectedPage || route.name === "login") && session.isPending)
    ) {
      return <RoutePlaceholder title={t("auth.checkingSession")} />
    }
    if (protectedPage && session.isError) {
      return (
        <RoutePlaceholder title={t("auth.sessionFailed")} onNavigate={navigate}>
          <Button variant="outline" onClick={() => void session.refetch()}>
            {t("catalog.retry")}
          </Button>
        </RoutePlaceholder>
      )
    }
    if (protectedPage && user && !canAccessRoute(user.role, route)) {
      return <RoutePlaceholder {...pageProps} title={t("auth.forbidden")} />
    }

    switch (route.name) {
      case "catalog":
        return (
          <CatalogPage
            currentUser={user}
            isAuthLoading={session.isPending}
            onNavigate={navigate}
          />
        )
      case "pedal-detail":
        return (
          <PedalDetailPage
            {...pageProps}
            currentUser={user}
            id={route.id}
            isAuthLoading={session.isPending}
            key={route.id}
          />
        )
      case "login":
        return (
          <LoginPage
            onNavigate={(destination) => navigate(destination, true)}
          />
        )
      case "orders":
        return <OrdersPage {...pageProps} />
      case "order-detail":
        return (
          <OrderDetailPage
            {...pageProps}
            id={route.id}
            isAdmin={user?.role === "admin"}
          />
        )
      case "admin-orders":
        return <AdminOrdersPage {...pageProps} />
      case "admin-inventory":
        return <AdminInventoryPage {...pageProps} />
      case "not-found":
        return <RoutePlaceholder {...pageProps} title={t("routes.notFound")} />
    }
  }

  return (
    <>
      <a
        className="fixed top-3 left-3 z-50 -translate-y-20 bg-foreground px-4 py-2 text-sm font-medium text-background transition-transform duration-150 focus-visible:translate-y-0 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
        href="#main-content"
      >
        {t("a11y.skipToContent")}
      </a>
      {renderPage()}
    </>
  )
}

function RoutePlaceholder({
  accountNavigation,
  children,
  onNavigate,
  title,
}: {
  accountNavigation?: React.ReactNode
  children?: React.ReactNode
  onNavigate?: (path: string) => void
  title: string
}) {
  const { t } = useI18n()
  return (
    <main className="min-h-svh bg-background text-foreground" id="main-content">
      <div className="mx-auto flex max-w-6xl items-center justify-end px-4 py-4 sm:px-6 lg:px-8">
        {accountNavigation}
      </div>
      <div className="grid min-h-[70svh] place-content-center justify-items-center gap-5 px-4">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {onNavigate && (
          <div className="flex gap-3">
            <AppLink
              className={buttonVariants()}
              href="/"
              onNavigate={onNavigate}
            >
              {t("orders.backToCatalog")}
            </AppLink>
            {children}
          </div>
        )}
      </div>
    </main>
  )
}

export default App
