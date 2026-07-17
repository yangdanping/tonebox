import * as React from "react"

import { CatalogPage } from "@/features/pedals/CatalogPage"
import { PedalDetailPage } from "@/features/pedals/PedalDetailPage"
import { LocaleProvider } from "@/i18n/LocaleProvider"
import { useI18n } from "@/i18n/useI18n"

function getDetailId(path: string) {
  const match = /^\/pedals\/(\d+)$/.exec(path)

  return match?.[1] ?? null
}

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

  const detailId = getDetailId(path)

  return (
    <>
      <a
        className="fixed top-3 left-3 z-50 -translate-y-20 bg-foreground px-4 py-2 text-sm font-medium text-background transition-transform duration-150 focus-visible:translate-y-0 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
        href="#main-content"
      >
        {t("a11y.skipToContent")}
      </a>
      {detailId !== null ? (
        <PedalDetailPage id={detailId} key={detailId} onNavigate={navigate} />
      ) : (
        <CatalogPage onNavigate={navigate} />
      )}
    </>
  )
}

export default App
