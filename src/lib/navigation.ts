import type * as React from "react"

export function shouldHandleClientNavigation(
  event: React.MouseEvent<HTMLAnchorElement>
) {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    event.currentTarget.target !== "_blank"
  )
}

export function preserveLocale(pathname: string) {
  const lang = new URLSearchParams(window.location.search).get("lang")

  if (!lang) {
    return pathname
  }

  const url = new URL(pathname, window.location.origin)
  url.searchParams.set("lang", lang)
  return `${url.pathname}${url.search}`
}
