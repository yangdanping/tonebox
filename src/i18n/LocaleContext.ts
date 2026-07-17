import * as React from "react"

import { DEFAULT_LOCALE, translate, type Locale, type Translate } from "./translation"

export type LocaleContextValue = {
  locale: Locale
  t: Translate
}

export const LocaleContext = React.createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  t: (key, params, fallback) => translate(DEFAULT_LOCALE, key, params, fallback),
})
