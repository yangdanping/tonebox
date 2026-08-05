import * as React from "react"

import { resolveAppRoute } from "@/app-routes"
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

  let page: React.ReactNode

  switch (route.name) {
    case "catalog":
      page = <CatalogPage onNavigate={navigate} />
      break
    case "pedal-detail":
      page = (
        <PedalDetailPage id={route.id} key={route.id} onNavigate={navigate} />
      )
      break
    case "login":
      page = <RoutePlaceholder title={t("routes.login")} />
      break
    case "orders":
      page = <RoutePlaceholder title={t("routes.orders")} />
      break
    case "order-detail":
      page = <RoutePlaceholder title={t("routes.orderDetail")} />
      break
    case "admin-orders":
      page = <RoutePlaceholder title={t("routes.adminOrders")} />
      break
    case "not-found":
      page = <RoutePlaceholder title={t("routes.notFound")} />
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

function RoutePlaceholder({ title }: { title: string }) {
  return (
    <main
      className="grid min-h-svh place-items-center bg-background px-4 text-foreground"
      id="main-content"
    >
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
    </main>
  )
}

export default App
