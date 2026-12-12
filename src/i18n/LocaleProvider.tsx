import * as React from "react"

import { subscribeToNavigation } from "@/lib/navigation"

import { LocaleContext } from "./LocaleContext"
import { readInitialLocale, translate, type Translate } from "./translation"

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = React.useSyncExternalStore(
    subscribeToNavigation,
    readInitialLocale
  )

  React.useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const t = React.useCallback<Translate>(
    (key, params, fallback) => translate(locale, key, params, fallback),
    [locale]
  )

  const value = React.useMemo(() => ({ locale, t }), [locale, t])

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  )
}
