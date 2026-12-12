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
  if (!url.searchParams.has("lang")) url.searchParams.set("lang", lang)
  return `${url.pathname}${url.search}`
}

export function withCatalogFilters(path: string) {
  const current = new URLSearchParams(window.location.search)
  const url = new URL(path, window.location.origin)
  for (const key of ["q", "type", "tone"]) {
    const value = current.get(key)
    if (value) url.searchParams.set(key, value)
  }
  return url.pathname + url.search
}

export function loginPath() {
  const returnTo = window.location.pathname + window.location.search
  return returnTo === "/"
    ? "/login"
    : `/login?${new URLSearchParams({ returnTo })}`
}

export function subscribeToNavigation(listener: () => void) {
  window.addEventListener("popstate", listener)
  return () => window.removeEventListener("popstate", listener)
}

export function navigate(path: string, replace = false) {
  const method = replace ? "replaceState" : "pushState"
  window.history[method](null, "", path)
  window.dispatchEvent(new Event("popstate"))
  document.documentElement.scrollTop = 0
}
