import * as React from "react"

import { LocaleContext } from "./LocaleContext"
import { readInitialLocale, translate, type Locale, type Translate } from "./translation"

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale] = React.useState<Locale>(readInitialLocale)

  React.useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const t = React.useCallback<Translate>(
    (key, params, fallback) => translate(locale, key, params, fallback),
    [locale]
  )

  const value = React.useMemo(
    () => ({ locale, t }),
    [locale, t]
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
