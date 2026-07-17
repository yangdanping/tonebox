import * as React from "react"

import { LocaleContext } from "./LocaleContext"

export function useI18n() {
  return React.useContext(LocaleContext)
}
